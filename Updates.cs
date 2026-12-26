using System;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Diagnostics;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
using System.Windows.Forms;

// No URLs, paths or commands are accepted from the WebViews.
internal sealed class Updates {
    const string Repo="wparkbr/CartaoFacil-Desktop";
    const string Latest="https://api.github.com/repos/"+Repo+"/releases?per_page=25";
    const int Limit=32*1024*1024;
    static readonly string Local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    static readonly string Cache=Path.Combine(Local,"CartaoFacilDesktopBeta","Updates");
    static readonly string Installed=Path.Combine(Local,"Programs","CartaoFacilDesktopBeta","CartaoFacilBeta.exe");
    static readonly Version Current=new Version(Build.Version);
    readonly Action<string> notify;
    Package ready;
    bool busy;
    internal string Status="자동 업데이트 확인 중…";
    internal Updates(Action<string> report){notify=report;}

    public sealed class Release {
        public string tag_name {get;set;}
        public bool? draft {get;set;}
        public bool? prerelease {get;set;}
    }
    internal sealed class Package {
        internal readonly Version Number;
        readonly byte[] payload;
        internal Package(Version number,byte[] contents){Number=number;payload=contents;}
        internal void Launch(int pid){
            Directory.CreateDirectory(Cache);
            string file=Path.Combine(Cache,"setup-"+Guid.NewGuid().ToString("N")+".exe");
            using(var stream=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                stream.Write(payload,0,payload.Length);
            }
            using(var stream=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
                using(var sha=SHA256.Create()){
                    if(!Equal(sha.ComputeHash(stream),sha.ComputeHash(payload)))throw new InvalidDataException();
                }
                if(FileVersionInfo.GetVersionInfo(file).FileVersion!=Number+".0")throw new InvalidDataException();
                Process.Start(new ProcessStartInfo(file,"/update "+pid){UseShellExecute=false,WorkingDirectory=Cache});
            }
        }
    }
    static bool Equal(byte[] a,byte[] b){return Convert.ToBase64String(a)==Convert.ToBase64String(b);}

    internal static Package Check(Version current,Func<string,int,byte[]> get){
        var json=new JavaScriptSerializer{MaxJsonLength=2*1024*1024};
        var releases=json.Deserialize<Release[]>(Encoding.UTF8.GetString(get(Latest,2*1024*1024)));
        if(releases==null)throw new InvalidDataException();
        Version next=null;
        foreach(var release in releases){
            if(release==null||release.draft!=false||release.prerelease!=true)continue;
            string id=release.tag_name??"";
            Version candidate;
            if(!Regex.IsMatch(id,@"\Av[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}-beta\z")||
               !Version.TryParse(id.Substring(1,id.Length-6),out candidate)||id!="v"+candidate+"-beta")continue;
            if(next==null||candidate>next)next=candidate;
        }
        if(next==null)throw new InvalidDataException();
        if(next<=current)return null;
        string tag="v"+next+"-beta";
        string prefix="https://github.com/"+Repo+"/releases/download/"+tag+"/";
        string name="CartaoFacil-Setup-"+next+"-beta.exe";
        byte[] sums=get(prefix+"SHA256SUMS",256),signature=get(prefix+"SHA256SUMS.sig",512);
        using(var rsa=new RSACryptoServiceProvider()){
            rsa.PersistKeyInCsp=false;
            rsa.ImportParameters(new RSAParameters{Modulus=Convert.FromBase64String(Build.Modulus),Exponent=Convert.FromBase64String(Build.Exponent)});
            if(!rsa.VerifyData(sums,"SHA256",signature))throw new InvalidDataException();
        }
        string line=Encoding.ASCII.GetString(sums);
        if(!Regex.IsMatch(line,@"\A[a-f0-9]{64}  "+Regex.Escape(name)+@"\n\z"))throw new InvalidDataException();
        byte[] payload=get(prefix+name,Limit);
        using(var sha=SHA256.Create()){
            string hex=BitConverter.ToString(sha.ComputeHash(payload)).Replace("-","").ToLowerInvariant();
            if(payload.Length==0||payload.Length>Limit||line.Substring(0,64)!=hex)throw new InvalidDataException();
        }
        return new Package(next,payload);
    }
    internal static byte[] Download(string url,int max){
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        var uri=new Uri(url);
        for(int i=0;i<5;i++){
            if(uri.Scheme!="https"||!uri.IsDefaultPort||uri.UserInfo!=""||
                !(uri.Host=="api.github.com"||uri.Host=="github.com"||uri.Host=="release-assets.githubusercontent.com"||uri.Host=="objects.githubusercontent.com"))
                throw new InvalidDataException();
            var req=(HttpWebRequest)WebRequest.Create(uri);
            req.UserAgent="CartaoFacil-Desktop/"+Build.Version;
            req.AllowAutoRedirect=false;
            req.Timeout=20000;req.ReadWriteTimeout=20000;
            using(var response=(HttpWebResponse)req.GetResponse()){
                int code=(int)response.StatusCode;
                if(code==301||code==302||code==303||code==307||code==308){
                    uri=new Uri(uri,response.Headers["Location"]);continue;
                }
                if(code!=200||response.ContentLength>max)throw new InvalidDataException();
                using(var data=new MemoryStream())
                using(var input=response.GetResponseStream()){
                    byte[] buf=new byte[16384];
                    int n;
                    while((n=input.Read(buf,0,buf.Length))>0){
                        if(data.Length+n>max)throw new InvalidDataException();
                        data.Write(buf,0,n);
                    }
                    return data.ToArray();
                }
            }
        }
        throw new InvalidDataException();
    }
    void Report(string message){Status=message;notify(message);}
    internal async void Refresh(){
        if(busy||ready!=null)return;
        if(!String.Equals(Application.ExecutablePath,Installed,StringComparison.OrdinalIgnoreCase)){
            Report("설치한 앱에서 자동 업데이트를 사용할 수 있습니다.");return;
        }
        busy=true;
        Report("자동 업데이트 확인 중…");
        try{
            ready=await Task.Run(()=>Check(Current,Download));
            Report(ready==null?"최신 베타 버전입니다.":ready.Number+" 베타 준비 완료 · 앱을 닫으면 설치됩니다.");
        }catch{Report("업데이트를 확인하지 못했습니다. 다음 실행 때 다시 확인합니다.");}
        finally{busy=false;}
    }
    internal static void Clean(){
        try{
            if(!Directory.Exists(Cache))return;
            foreach(string path in Directory.GetFiles(Cache,"setup-*.exe")){
                if(Regex.IsMatch(Path.GetFileName(path),@"\Asetup-[a-f0-9]{32}\.exe\z")&&File.GetLastWriteTimeUtc(path)<DateTime.UtcNow.AddMinutes(-5))
                    try{File.Delete(path);}catch(IOException){}
            }
        }catch(IOException){}catch(UnauthorizedAccessException){}
    }
    internal void OnExit(){
        if(ready==null)return;
        try{ready.Launch(Process.GetCurrentProcess().Id);}
        catch{ /* Retry on the next launch. Never block a normal close. */ }
    }
}
