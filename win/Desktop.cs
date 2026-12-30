using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using System.ComponentModel;

internal static class Program {
    internal static EventWaitHandle Signal(string id){
        return new EventWaitHandle(false,EventResetMode.AutoReset,@"Local\BellValleyFarm3"+id);
    }
    [STAThread]
    static void Main(string[] args){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try{
            string cmd=args.Length==0?"":args[0];
            if(cmd=="--remove"&&Path.GetDirectoryName(Application.ExecutablePath).TrimEnd('\\').Equals(Path.GetTempPath().TrimEnd('\\'),StringComparison.OrdinalIgnoreCase)){
                for(int n=0;;n++){
                    Thread.Sleep(500);
                    try{Install.Remove();break;}
                    catch(IOException){if(n>=10)throw;}
                    catch(UnauthorizedAccessException){if(n>=10)throw;}
                }
                MessageBox.Show("已卸载，农场存档已保留。",Install.Title);return;
            }
            if(!Install.Installed){Application.Run(new Launcher(true,""));return;}
            if(cmd=="--uninstall"){Install.Uninstall();return;}
            if(Install.Live>Updater.Current){
                Process.Start(Install.Destination(Install.Live),cmd=="--check"?"--check":"");return;
            }
            bool primary;
            using(var mutex=new Mutex(true,@"Local\BellValleyFarmLauncher"+Updater.Number(Updater.Current),out primary)){
                if(!primary){using(var ev=Signal(cmd=="--check"?"Check":"Show"))ev.Set();return;}
                Install.Prune(false);
                Application.Run(new Launcher(false,cmd));
            }
        }catch(Exception ex){MessageBox.Show("操作未完成。\n"+ex.Message,Install.Title,MessageBoxButtons.OK,MessageBoxIcon.Information);}
    }
}

internal sealed class Launcher : Form {
    readonly CheckBox startup=new CheckBox();
    readonly Label status=new Label();
    readonly Button go=new Button(),check=new Button();
    readonly EventWaitHandle restore=Program.Signal("Show"),request=Program.Signal("Check"),stop=Program.Signal("Stop");
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();
    BackgroundWorker job;
    DateTime next=DateTime.MinValue;
    bool ready=false;
    void Add(Control c,string text,int x,int y,int w,int h){
        c.Text=text;c.SetBounds(x,y,w,h);Controls.Add(c);
    }
    void Style(Button button,Color color){
        button.FlatStyle=FlatStyle.Flat;button.FlatAppearance.BorderSize=0;
        button.BackColor=color;button.ForeColor=Color.White;button.Cursor=Cursors.Hand;
    }
    void OpenPanel(){
        Show();WindowState=FormWindowState.Normal;Activate();
    }
    FarmLan lan;
    protected override void OnFormClosed(FormClosedEventArgs e){if(lan!=null)lan.Dispose();base.OnFormClosed(e);}
    void Play(){
        try{
            if(ready || Install.Live>Updater.Current){Process.Start(Install.Destination(Install.Live),"--play");Close();return;}
            if(lan==null)try{lan=new FarmLan();}catch{}
            using(var process=Process.Start(ValleyTrial.LaunchInfo(Install.Data,lan==null?"":lan.Fragment))){
                if(process==null)throw new IOException("未能启动游戏。");
            }
            WindowState=FormWindowState.Minimized;
        }catch(Exception ex){OpenPanel();MessageBox.Show(ex.Message,Install.Title);}
    }
    void Check(){
        if(job!=null&&job.IsBusy)return;
        if(ready){status.Text="更新已安装。保存并关闭原游戏后，点击进入新版。";return;}
        next=DateTime.UtcNow.AddHours(4);
        status.Text="正在查询 GitHub 最新稳定版…";
        job=new BackgroundWorker{WorkerReportsProgress=true};
        check.Enabled=false;
        job.DoWork+=(o,e)=>{
            var p=Updater.Latest();
            if(p.Version<=Updater.Current||p.Version<=Install.Live)return;
            job.ReportProgress(1,Updater.Number(p.Version));
            byte[] bytes=Updater.Download(p);
            e.Result=Tuple.Create(p.Version,bytes);
        };
        job.ProgressChanged+=(o,e)=>status.Text="正在下载 v"+e.UserState+" 并核验签名…";
        job.RunWorkerCompleted+=(o,e)=>{
            if(IsDisposed)return;
            check.Enabled=true;
            try{
                if(e.Error!=null)throw e.Error;
                if(e.Result==null){
                    status.Text="当前已是最新版本  ·  "+DateTime.Now.ToString("HH:mm")+" 检查";return;
                }
                var data=(Tuple<Version,byte[]>)e.Result;
                Install.Apply(data.Item1,data.Item2,startup.Checked);
                ready=true;status.Text="已安装 v"+Updater.Number(data.Item1)+"。请先保存并关闭原游戏。";
                go.Text="进入新版";check.Enabled=false;
            }catch(Exception ex){status.Text="更新未完成，仍可离线游玩。"+ex.Message;}
        };
        job.RunWorkerAsync();
    }
    internal Launcher(bool setup,string cmd){
        Font=new Font("Microsoft YaHei UI",10);AutoScaleMode=AutoScaleMode.Dpi;
        AutoScaleDimensions=new SizeF(96,96);
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Text=Install.Title+(setup?"  |  安装向导":"  |  启动器");
        BackColor=Color.FromArgb(255,248,228);ForeColor=Color.FromArgb(94,52,30);
        ClientSize=new Size(530,375);StartPosition=FormStartPosition.CenterScreen;
        MaximizeBox=false;FormBorderStyle=FormBorderStyle.FixedSingle;
        var icon=new PictureBox{Image=Image.FromStream(typeof(Launcher).Assembly.GetManifestResourceStream("logo.png")),SizeMode=PictureBoxSizeMode.Zoom};
        Add(icon,"",29,26,64,64);
        Add(new Label{Font=new Font(Font.FontFamily,19,FontStyle.Bold)},Install.Title,104,19,410,44);
        Add(new Label{ForeColor=Color.Sienna},"相伴季     /     v"+Updater.Number(Updater.Current)+(setup?"     ·     安装向导":"     ·     游戏启动器"),108,64,385,34);
        Add(new Label(),setup?"安装到当前用户，创建桌面与开始菜单快捷方式":"启动时和运行期间每 4 小时检查更新，自动下载并安装。",31,113,477,30);
        if(setup){
            Add(new TextBox{ReadOnly=true,BorderStyle=BorderStyle.FixedSingle,BackColor=Color.White},Install.Folder,33,146,463,28);
        }else Add(new Label(),"启动游戏后本窗口最小化。关闭启动器即可停止检查。",31,146,476,32);
        Add(startup,"登录 Windows 时自动启动游戏",33,187,457,33);
        startup.Checked=File.Exists(Install.Startup);
        Add(status,setup?"保留旧版农场存档。可在 Windows 已安装的应用中卸载。":"准备检查更新…",31,232,470,55);
        status.ForeColor=Color.FromArgb(119,85,63);
        Add(check,setup?"取消":"检查更新",33,298,142,48);
        Add(go,setup?"安装并打开":"开始游戏",190,298,307,48);
        Style(go,Color.FromArgb(92,142,53));Style(check,Color.FromArgb(164,106,57));
        AcceptButton=go;ActiveControl=go;
        if(setup){
            check.Click+=(o,e)=>Close();
            go.Click+=(o,e)=>{
                try{
                    go.Enabled=false;
                    Install.Apply(Updater.Current,File.ReadAllBytes(Application.ExecutablePath),startup.Checked);
                    Process.Start(Install.Destination(Updater.Current));Close();
                }catch(Exception ex){go.Enabled=true;MessageBox.Show("安装未完成。\n"+ex.Message,Text);}
            };
        }else{
            startup.Click+=(o,e)=>{
                try{Install.Toggle(Install.Destination(Install.Live),startup.Checked);}
                catch(Exception ex){startup.Checked=File.Exists(Install.Startup);MessageBox.Show(ex.Message,Text);}
            };
            check.Click+=(o,e)=>Check();
            go.Click+=(o,e)=>Play();
            Shown+=(o,e)=>{Check();if(cmd=="--play")Play();};
            timer.Interval=650;
            timer.Tick+=(o,e)=>{
                if(stop.WaitOne(0)){Close();return;}
                if(restore.WaitOne(0))OpenPanel();
                if(request.WaitOne(0)){OpenPanel();Check();}
                if(DateTime.UtcNow>=next&&!ready)Check();
            };
            timer.Start();
        }
        FormClosed+=(o,e)=>{timer.Stop();timer.Dispose();restore.Dispose();request.Dispose();stop.Dispose();};
    }
}
