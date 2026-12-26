using System;
using System.IO;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:System.Reflection.AssemblyProduct("CartãoFácil Desktop Beta")]

sealed class Desktop : Form {
    const string Home="https://beta.cartaofacil.invalid/panel.html";
    readonly WebView2 panel=new WebView2();
    readonly bool preview;
    readonly JavaScriptSerializer json=new JavaScriptSerializer();
    readonly Attachments files=new Attachments();
    readonly Updates updates;
    bool picking;
    public class Request {
        public string id {get;set;}
        public string lang {get;set;}
        public string action {get;set;}
        public string text {get;set;}
        public string[] keys {get;set;}
    }
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    static extern bool SetProcessDPIAware();

    [STAThread] static void Main(string[] args){
        using(var mutex=new Mutex(false,@"Local\CartaoFacil.Desktop.Beta.v2")){
            try{if(!mutex.WaitOne(0)){MessageBox.Show(Ui.T("CartãoFácil Beta가 열려 있습니다.","O CartãoFácil Beta já está aberto."));return;}}
            catch(AbandonedMutexException){}
            try{
                SetProcessDPIAware();
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                var main=new Desktop(Array.IndexOf(args,"--preview")>=0);
                Application.Run(main);
                main.updates.OnExit();
            }finally{mutex.ReleaseMutex();}
        }
    }
    Desktop(bool test){
        preview=test;
        RefreshTitle("");
        updates=new Updates(message=>{
            if(IsDisposed||Disposing)return;
            RefreshTitle(message);
            Post(new {update=message,version=Build.Version});
        });
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(243,248,246);
        StartPosition=FormStartPosition.CenterScreen;
        MinimumSize=new Size(400,490);
        var area=Screen.FromPoint(Cursor.Position).WorkingArea;
        Size=new Size(Math.Min(1160,area.Width-24),Math.Min(930,area.Height-36));
        panel.Dock=DockStyle.Fill;
        Controls.Add(panel);
        panel.AllowExternalDrop=false;
        Shown+=Start;
    }
    void RefreshTitle(string status){
        Text="CartãoFácil Desktop  "+Build.Version+" Beta"+(preview?Ui.T("  ·  미리보기 전용","  ·  Prévia"):"");
        if(status.StartsWith("ready:",StringComparison.Ordinal)){
            var version=status.Substring(6);
            Text+="  ·  "+Ui.T(version+" 베타 준비 완료 · 앱을 닫으면 설치됩니다.","Beta "+version+" pronta. Feche o aplicativo para instalar.");
        }
    }
    async void Start(object sender,EventArgs args){
        try{
            string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CartaoFacilDesktopBeta","Panel");
            var env=await CoreWebView2Environment.CreateAsync(null,folder);
            await panel.EnsureCoreWebView2Async(env);
            var core=panel.CoreWebView2;
            core.Settings.AreHostObjectsAllowed=false;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            core.DownloadStarting+=(s,e)=>e.Cancel=true;
            core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
            core.NavigationStarting+=(s,e)=>{if(e.Uri!=Home)e.Cancel=true;};
            core.SetVirtualHostNameToFolderMapping(new Uri(Home).Host,Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"ui"),CoreWebView2HostResourceAccessKind.Deny);
            core.WebMessageReceived+=HandleRequest;
            core.Navigate(Home);
            var timer=new System.Windows.Forms.Timer {Interval=6*60*60*1000};
            timer.Tick+=delegate{updates.Refresh();};
            FormClosed+=delegate{timer.Dispose();};
            timer.Start();
            Updates.Clean();
            updates.Refresh();
        }catch(Exception){
            MessageBox.Show(Ui.T("Microsoft Edge WebView2 Runtime과 설치 파일을 확인하세요.","Verifique o Microsoft Edge WebView2 Runtime e o instalador."),Text);
            Close();
        }
    }
    void Post(object data){
        if(!IsDisposed&&!Disposing&&panel.CoreWebView2!=null&&panel.CoreWebView2.Source==Home)
            panel.CoreWebView2.PostWebMessageAsJson(json.Serialize(data));
    }
    async void HandleRequest(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=Home||panel.CoreWebView2.Source!=Home)return;
        Request job=null;
        try{
            job=json.Deserialize<Request>(e.WebMessageAsJson);
            if(job.action=="init"){
                Ui.Portuguese=job.lang=="pt-BR";
                RefreshTitle(updates.Status);
                Post(new {preview,update=updates.Status,version=Build.Version});
                return;
            }
            if(job.action=="checkUpdate"){updates.Refresh();return;}
            Guid id;
            if(!Guid.TryParseExact(job.id,"D",out id))return;
            object data;
            switch(job.action){
                case "pickFiles":
                    if(picking)throw new Exception(Ui.T("파일 선택창이 열려 있습니다.","A janela de seleção de arquivos já está aberta."));
                    picking=true;
                    try{
                        await Task.Yield();
                        if(IsDisposed||panel.CoreWebView2.Source!=Home)return;
                        data=files.Pick(this);
                    }finally{picking=false;}
                    break;
                case "copyFiles":
                    if(preview||picking)throw new Exception(Ui.T("지금은 복사할 수 없습니다.","Não é possível copiar agora."));
                    data=files.Copy(job.keys);break;
                case "copyText":
                    if(preview||picking||String.IsNullOrWhiteSpace(job.text)||job.text.Length>16000||job.text.IndexOf('\0')>=0)
                        throw new Exception(Ui.T("문구를 확인하세요.","Verifique a mensagem."));
                    Clipboard.SetText(job.text);
                    data=new {copied=true};break;
                default: throw new Exception(Ui.T("지원하지 않는 작업입니다.","Ação não disponível."));
            }
            Post(new {id=job.id,result=data});
        }catch(Exception ex){
            if(job!=null)Post(new {id=job.id,error=ex.GetType()==typeof(Exception)?ex.Message:Ui.T("작업에 실패했습니다. 내용을 확인하세요.","Não foi possível concluir a operação. Verifique os dados.")});
        }
    }
}
