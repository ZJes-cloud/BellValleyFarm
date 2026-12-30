#if ISOLATED
using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;

internal static class QA{
 static void Require(bool b){if(!b)throw new Exception("Verification failed");}
 [STAThread]
 static void Main(string[] args){
    Application.EnableVisualStyles();
    var p=args.Length==0?Updater.Read(File.ReadAllText("update.txt")):Updater.Latest();
    byte[] bytes=args.Length==0?File.ReadAllBytes("BellValleySetup.exe"):Updater.Download(p);
    Updater.Verify(p,bytes);
    Require(Updater.Current.Equals(p.Version));
    Console.WriteLine("Verified "+p.Version+" SHA256 and manifest RSA "+p.Digest);
    bool bad=false;
    try{Updater.Read(File.ReadAllText("update.txt").Replace("|3.","|9."));}catch{bad=true;}
    Require(bad);
    bytes[20]^=1;bad=false;try{Updater.Verify(p,bytes);}catch{bad=true;}
    Require(bad);bytes[20]^=1;
    if(args.Length>0) return;
    var v=new Version(3,2,1,0);
    Install.Apply(v,bytes,false);
    Require(!File.Exists(Install.Startup)&&File.Exists(Install.Desktop)&&File.Exists(Install.Menu));
    Install.Toggle(Install.Destination(v),true);Require(File.Exists(Install.Startup));
    Install.Apply(p.Version,bytes,true);
    Require(Install.Live==p.Version);
    dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
    foreach(var target in new[]{Install.Desktop,Install.Menu,Install.Startup}){
      dynamic link=shell.CreateShortcut(target);
      Require(String.Equals(link.TargetPath,Install.Destination(p.Version),StringComparison.OrdinalIgnoreCase));
      Require((string)link.Arguments==(target==Install.Startup?"--play":""));
    }
    Install.Prune(false);
    Require(!File.Exists(Install.Destination(v)));
    Install.Toggle(Install.Destination(p.Version),false);Require(!File.Exists(Install.Startup));
    var pi=ValleyTrial.LaunchInfo(Install.Data);Require(File.Exists(pi.FileName)&&pi.Arguments.Contains("#desktop"));
    foreach(bool setup in new[]{true,false}){
        using(var form=new Launcher(setup,"")){
          form.ShowInTaskbar=false;form.Opacity=0;form.Show();form.PerformLayout();
          using(var bmp=new Bitmap(form.Width,form.Height)){
            form.DrawToBitmap(bmp,new Rectangle(0,0,form.Width,form.Height));bmp.Save(setup?"setup.png":"launcher.png");
          }
          if(!setup){
            var flags=System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic;
            var tray=(NotifyIcon)typeof(Launcher).GetField("tray",flags).GetValue(form);
            var opt=(CheckBox)typeof(Launcher).GetField("discovery",flags).GetValue(form);
            Require(opt.Enabled&&opt.Checked&&tray.Visible);
            form.Close();
            Require(!form.IsDisposed&&!form.Visible&&tray.Visible);
            tray.ContextMenuStrip.Items[1].PerformClick();
            Require(!opt.Checked);
            tray.ContextMenuStrip.Items[1].PerformClick();
            Require(opt.Checked);
            tray.ContextMenuStrip.Items[2].PerformClick();
            Require(form.IsDisposed&&!tray.Visible);
            Console.WriteLine("PASS tray background, toggle, explicit quit");
          }
        }
    }
    Install.Remove();
    Require(!File.Exists(Install.Startup)&&!File.Exists(Install.Desktop)&&!File.Exists(Install.Menu)&&!File.Exists(Install.Destination(p.Version)));
    Require(File.Exists(Path.Combine(Install.Data,"game.html")));
    Console.WriteLine("PASS: shortcuts, startup toggle, update, cleanup, save isolation, Edge");
 }
}
#endif
