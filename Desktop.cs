using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Drawing;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:System.Reflection.AssemblyProduct("CartãoFácil Desktop")]

sealed partial class Desktop : Form {
    const string Home="https://desktop.cartaofacil.invalid/panel.html";
    const string WhatsApp="https://web.whatsapp.com/";
    readonly string root=AppDomain.CurrentDomain.BaseDirectory;
    readonly WebView2 panel=new WebView2(), web=new WebView2();
    readonly bool preview;
    readonly JavaScriptSerializer json=new JavaScriptSerializer {MaxJsonLength=12000000};
    bool showWeb=true;
    string status="loading", active;
    readonly Dictionary<string,string> functions=new Dictionary<string,string>();
    readonly Attachments files=new Attachments();
    readonly Updates updates;
    #pragma warning disable 0649 // assigned by JavaScriptSerializer
    public class Request {
        public string id,action,op,name,strip,text,ticket;
        public bool self,visible;
        public int position,count;
        public object[] args;
        public string[] keys;
    }
    public class Result {
        public string id;
        public object result,progress;
    }
    #pragma warning restore 0649
    [STAThread] static void Main(string[] args){
        using(var mutex=new Mutex(false,@"Local\CartaoFacil.Desktop.v2")){
            try{ if(!mutex.WaitOne(0)){MessageBox.Show("CartãoFácil Desktop이 이미 실행 중입니다.");return;} }
            catch(AbandonedMutexException){}
            Friends.SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            var main=new Desktop(args.Contains("--preview"));
            Application.Run(main);
            main.updates.OnExit();
            mutex.ReleaseMutex();
        }
    }
    Desktop(bool test){
        preview=test;
        Text="CartãoFácil Desktop  "+Build.Version+(test?"    ·    미리보기 전용":"");
        updates=new Updates(message=>{
            if(IsDisposed||Disposing)return;
            if(message.Contains("준비 완료"))Text+="    ·    "+message;
            Post(new {update=message,version=Build.Version});
        });
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(243,248,246);
        StartPosition=FormStartPosition.CenterScreen;
        MinimumSize=new Size(820,570);
        var area=Screen.FromPoint(Cursor.Position).WorkingArea;
        Size=new Size(Math.Min(1510,area.Width-24),Math.Min(960,area.Height-36));
        Controls.Add(panel); Controls.Add(web);
        panel.AllowExternalDrop=web.AllowExternalDrop=false;
        Resize+=delegate {Arrange();};
        Shown+=Start;
        FormClosing+=delegate {CancelKakao();};
        Arrange();
    }
    void Arrange(){
        if(WindowState==FormWindowState.Minimized)return;
        int w=ClientSize.Width,h=ClientSize.Height;
        int left=showWeb?Math.Max(360,Math.Min(472,w*34/100)):w;
        panel.SetBounds(0,0,left,h);
        web.Visible=showWeb;
        if(!showWeb)return;
        int available=w-left-1;
        web.SetBounds(left+1,0,available,h);
        if(web.CoreWebView2!=null)web.ZoomFactor=Math.Min(1.0,Math.Max(.45,available/1020.0));
    }
    async Task InitView(WebView2 view,string profile){
        string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"CartaoFacilDesktop",profile);
        var env=await CoreWebView2Environment.CreateAsync(null,folder);
        await view.EnsureCoreWebView2Async(env);
        var core=view.CoreWebView2;
        core.Settings.AreHostObjectsAllowed=false;
        core.Settings.AreDevToolsEnabled=false;
        core.Settings.AreDefaultContextMenusEnabled=false;
        core.Settings.AreBrowserAcceleratorKeysEnabled=false;
        core.Settings.IsZoomControlEnabled=false;
        core.Settings.IsStatusBarEnabled=false;
        core.NewWindowRequested+=(s,e)=>e.Handled=true;
        core.DownloadStarting+=(s,e)=>e.Cancel=true;
        core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
        core.NavigationStarting+=(s,e)=>{
            if(view==panel?e.Uri!=Home:!e.Uri.StartsWith(WhatsApp,StringComparison.Ordinal))e.Cancel=true;
            else if(view==web){EndWeb("wrong");status="loading";Notify();}
        };
    }
    async void Start(object sender,EventArgs args){
        try{
            await InitView(panel,"Panel");
            await InitView(web,"WhatsApp");
            var local=panel.CoreWebView2;
            local.SetVirtualHostNameToFolderMapping(new Uri(Home).Host,Path.Combine(root,"ui"),CoreWebView2HostResourceAccessKind.Deny);
            local.WebMessageReceived+=HandleRequest;
            web.CoreWebView2.WebMessageReceived+=Remote;
            foreach(var name in new[]{"directoryTask","visibleChats","sendOne"}){
                if(preview&&name=="sendOne")continue;
                functions[name]=File.ReadAllText(Path.Combine(root,"scripts",name+".js"));
            }
            Arrange();
            local.Navigate(Home);
            web.CoreWebView2.Navigate(WhatsApp);
            var updater=new System.Windows.Forms.Timer {Interval=6*60*60*1000};
            updater.Tick+=delegate{updates.Refresh();};
            FormClosed+=delegate{updater.Dispose();};
            updater.Start();
            Updates.Clean();
            updates.Refresh();
            var timer=new System.Windows.Forms.Timer {Interval=1500};
            timer.Tick+=async (s,e)=>{
                if(IsDisposed||!showWeb)return;
                try{
                    string next=await web.CoreWebView2.ExecuteScriptAsync(
                        "location.origin!=='https://web.whatsapp.com'?'offline':document.querySelector('#pane-side,[data-testid=new_chat_contact_picker_contents],#side')?'ready':document.querySelector('canvas,[data-ref]')?'login':'waiting'");
                    var value=json.Deserialize<string>(next)??"offline";
                    if(status!=value){status=value;Notify();}
                }catch{}
            };
            FormClosed+=delegate{timer.Dispose();};timer.Start();
        }catch(Exception e){
            MessageBox.Show("앱을 열지 못했습니다. Microsoft Edge WebView2 Runtime과 설치 파일을 확인하세요.\n"+e.Message,Text);
            Close();
        }
    }
    void Post(object data){
        if(!IsDisposed&&panel.CoreWebView2!=null&&panel.CoreWebView2.Source==Home)
            panel.CoreWebView2.PostWebMessageAsJson(json.Serialize(data));
    }
    void Notify(){Post(new {status,preview});}
    void EndWeb(string error){
        if(active!=null){Post(new {id=active,result=new {error}});active=null;}
    }
    void Remote(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        // Web content can only return results for a single outstanding web job.
        if(active==null||!e.Source.StartsWith(WhatsApp,StringComparison.Ordinal))return;
        try{
            var packet=json.Deserialize<Result>(e.WebMessageAsJson);
            if(packet.id!=active)return;
            if(packet.progress!=null)Post(new {id=active,progress=packet.progress});
            else if(packet.result!=null){Post(new {id=active,result=packet.result});active=null;}
        }catch{EndWeb("unknown");}
    }
    async void HandleRequest(object sender,CoreWebView2WebMessageReceivedEventArgs e){
        if(e.Source!=Home||panel.CoreWebView2.Source!=Home)return;
        Request job=null;
        try{
            job=json.Deserialize<Request>(e.WebMessageAsJson);
            if(job.action=="init"){Notify();Post(new {update=updates.Status,version=Build.Version});return;}
            if(job.action=="checkUpdate"){updates.Refresh();return;}
            if(job.action=="view"){showWeb=job.visible;Arrange();return;}
            if(job.action=="reload"){if(active==null)web.CoreWebView2.Navigate(WhatsApp);return;}
            Guid id;
            if(!Guid.TryParseExact(job.id,"D",out id))return;
            if(job.action=="pickFiles"||job.action=="copyFiles"){
                // Leave the WebView2 event handler before opening a modal file picker.
                await Task.Yield();
                if(IsDisposed||panel.CoreWebView2.Source!=Home)return;
                object fileResult=job.action=="pickFiles"?files.Pick(this):files.Copy(job.keys);
                Post(new {id=job.id,result=fileResult});return;
            }
            if(job.action=="cancel"){
                if(active==job.id)await web.CoreWebView2.ExecuteScriptAsync("window.__cfCancelled="+json.Serialize(job.id));
                CancelKakao(job.id);return;
            }
            if(job.action=="whatsapp"){
                if(!showWeb||active!=null||!web.CoreWebView2.Source.StartsWith(WhatsApp,StringComparison.Ordinal)||
                    !functions.ContainsKey(job.op)||job.args==null){
                    Post(new {id=job.id,result=new {error="wrong"}});return;
                }
                active=job.id;
                string script="(()=>{if(location.origin!=='https://web.whatsapp.com')return false;const id="+json.Serialize(job.id)+
                    ";const windowProgress=progress=>{window.chrome.webview.postMessage({id,progress});return window.__cfCancelled!==id};"+
                    "Promise.resolve().then(()=>("+functions[job.op]+"\n)(..."+json.Serialize(job.args)+
                    ")).then(result=>window.chrome.webview.postMessage({id,result}),()=>window.chrome.webview.postMessage({id,result:{error:'unknown'}}));return true})()";
                if(await web.CoreWebView2.ExecuteScriptAsync(script)!="true"&&active==job.id)EndWeb("wrong");
                return;
            }
            await Kakao(job);
        }catch(Exception ex){
            if(job==null||IsDisposed)return;
            if(job.id==active)EndWeb("uncertain");
            else Post(new {id=job.id,error=ex.GetType()==typeof(Exception)?ex.Message:"작업을 중단했습니다. 연결을 다시 확인하세요."});
        }
    }
}

