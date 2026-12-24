using System;
using System.IO;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;
using System.Text.RegularExpressions;
using System.Runtime.InteropServices;

internal static class Install {
    internal const string Title="孢绒绒 · 风铃谷农场";
    static string Shell(Environment.SpecialFolder id){
#if ISOLATED
        string dir=Path.GetFullPath(Path.Combine("qa-install",id.ToString()));
        Directory.CreateDirectory(dir);return dir;
#else
        string location=Environment.GetFolderPath(id);
        if(String.IsNullOrEmpty(location))throw new DirectoryNotFoundException(id.ToString());
        return location;
#endif
    }
#if ISOLATED
    const string uninstall=@"Software\BellValleyTest\Uninstall";
    const string protocol=@"Software\BellValleyTest\Protocol";
#else
    const string uninstall=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\BellValleyFarm";
    const string protocol=@"Software\Classes\bellvalleyfarm";
#endif
    internal static readonly string Folder=Path.Combine(Shell(Environment.SpecialFolder.LocalApplicationData),"Programs","BellValleyFarm");
    internal static readonly string Data=Path.Combine(Shell(Environment.SpecialFolder.LocalApplicationData),"BellValley","PiroTrial");
    internal static string Destination(Version v){return Path.Combine(Folder,"BellValley-"+Updater.Number(v)+".exe");}
    internal static readonly string Desktop=Path.Combine(Shell(Environment.SpecialFolder.DesktopDirectory),Title+".lnk");
    internal static readonly string Startup=Path.Combine(Shell(Environment.SpecialFolder.Startup),Title+".lnk");
    internal static readonly string Menu=Path.Combine(Shell(Environment.SpecialFolder.Programs),Title+".lnk");
    internal static bool Installed { get {return String.Equals(Application.ExecutablePath,Destination(Updater.Current),StringComparison.OrdinalIgnoreCase);} }
    internal static Version Live {
        get {
            using(var k=Registry.CurrentUser.OpenSubKey(uninstall)){
                Version v;return k!=null&&Version.TryParse((string)k.GetValue("DisplayVersion")+".0",out v)?v:new Version(0,0,0,0);
            }
        }
    }
    static void Link(string file,string exe,string args) {
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link=shell.CreateShortcut(file);
        try{
            link.TargetPath=exe;link.WorkingDirectory=Folder;link.Description=Title;
            link.Arguments=args;link.IconLocation=exe+",0";link.Save();
        }finally{Marshal.FinalReleaseComObject(link);Marshal.FinalReleaseComObject(shell);}
    }
    internal static void Toggle(string exe,bool start){
        if(start)Link(Startup,exe,"--play");
        else if(File.Exists(Startup))File.Delete(Startup);
    }
    internal static void Apply(Version v,byte[] bytes,bool start){
        if(v<Live)throw new IOException("已经安装了较新的版本。");
        string file=Destination(v);
        Directory.CreateDirectory(Folder);
        if((File.GetAttributes(Folder)&FileAttributes.ReparsePoint)!=0)throw new IOException("请检查安装目录。");
        string temp=Path.Combine(Folder,Guid.NewGuid().ToString("N")+".tmp");
        try{
            if(!File.Exists(file)||!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(file),bytes)){
                using(var w=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                    w.Write(bytes,0,bytes.Length);w.Flush(true);
                }
                if(File.Exists(file))File.Replace(temp,file,null);
                else File.Move(temp,file);
            }
            Link(Desktop,file,"");Link(Menu,file,"");Toggle(file,start);
            using(var register=Registry.CurrentUser.CreateSubKey(protocol)){
                register.SetValue("","URL:BellValleyFarm");register.SetValue("URL Protocol","");
                using(var command=register.CreateSubKey(@"shell\open\command"))command.SetValue("","\""+file+"\" --check");
            }
            using(var r=Registry.CurrentUser.CreateSubKey(uninstall)){
                r.SetValue("DisplayName",Title);r.SetValue("DisplayIcon",file+",0");
                r.SetValue("UninstallString","\""+file+"\" --uninstall");
                r.SetValue("InstallLocation",Folder);r.SetValue("Publisher","ZJes-cloud");
                r.SetValue("EstimatedSize",bytes.Length/1024);r.SetValue("NoModify",1);r.SetValue("NoRepair",1);
                r.SetValue("DisplayVersion",Updater.Number(v));
            }
        }finally{if(File.Exists(temp))File.Delete(temp);}
    }
    internal static void Prune(bool all){
        if(!Directory.Exists(Folder)||(File.GetAttributes(Folder)&FileAttributes.ReparsePoint)!=0)return;
        foreach(string f in Directory.GetFiles(Folder,"BellValley-*.exe")){
            Match match=Regex.Match(Path.GetFileName(f),@"^BellValley-(\d+\.\d+\.\d+)\.exe$");
            Version version;
            if(!match.Success||!Version.TryParse(match.Groups[1].Value+".0",out version))continue;
            if(all||version<Updater.Current){
                try{File.Delete(f);}catch(IOException){if(all)throw;}catch(UnauthorizedAccessException){if(all)throw;}
            }
        }
        if(all&&Directory.GetFileSystemEntries(Folder).Length==0)Directory.Delete(Folder);
    }
    internal static void Remove(){
        Prune(true);
        foreach(string path in new[]{Desktop,Startup,Menu})if(File.Exists(path))File.Delete(path);
        Registry.CurrentUser.DeleteSubKeyTree(protocol,false);
        Registry.CurrentUser.DeleteSubKeyTree(uninstall,false);
    }
    internal static void Uninstall(){
        if(MessageBox.Show("卸载游戏、桌面图标与开机启动项？\n农场存档和个人设置将保留。",Title,MessageBoxButtons.YesNo,MessageBoxIcon.Question)!=DialogResult.Yes)return;
        using(var ev=Program.Signal("Stop"))ev.Set();
        string tmp=Path.Combine(Path.GetTempPath(),"BellValley-"+Guid.NewGuid().ToString("N")+".exe");
        File.Copy(Application.ExecutablePath,tmp);
        Process.Start(tmp,"--remove");
    }
}
