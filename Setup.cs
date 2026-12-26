using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly:AssemblyProduct("CartãoFácil Desktop Setup")]

static class Setup {
    const string Name="CartãoFácil Desktop";
    const string Key=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\CartaoFacilDesktop";
    static readonly string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","CartaoFacilDesktop");
    static readonly string exe=Path.Combine(root,"CartaoFacil.exe");
    static readonly string remove=Path.Combine(root,"Uninstall.exe");
    // Use a stable filename even on machines where WSH transliterates accents.
    static string Link(Environment.SpecialFolder folder){return Path.Combine(Environment.GetFolderPath(folder),"CartaoFacil Desktop.lnk");}
    static readonly Environment.SpecialFolder[] places={Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolder.Programs};
    static void Shortcut(string file,bool preview=false){
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link=shell.CreateShortcut(file);
        link.TargetPath=exe;link.IconLocation=exe+",0";link.WorkingDirectory=root;
        link.Arguments=preview?"--preview":"";
        link.Description=Name+" "+Build.Version;link.Save();
        if(!File.Exists(file))throw new IOException("바로가기를 만들지 못했습니다.");
    }
    static readonly string previewLink=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"CartaoFacil Desktop (Preview).lnk");
    static bool Ask(string msg){
        return MessageBox.Show(msg,Name,MessageBoxButtons.OKCancel,MessageBoxIcon.Information)==DialogResult.OK;
    }
    static void Install(bool test,bool automatic){
        if(!automatic&&!test&&!Ask(Name+" "+Build.Version+"을 설치할까요?\n\n현재 사용자에게만 설치하고 바탕화면과 시작 메뉴에 바로가기를 만듭니다.\n새 버전은 GitHub에서 자동 확인하고 앱을 닫을 때 설치합니다.\n\n"+root))return;
        if(Directory.Exists(root)&&Directory.EnumerateFileSystemEntries(root).Any()&&!File.Exists(remove))
            throw new Exception("설치 위치에 다른 파일이 있습니다. "+root);
        string stage=root+"-"+Guid.NewGuid().ToString("N");
        using(var zip=Payload())zip.ExtractToDirectory(stage);
        File.Copy(Application.ExecutablePath,Path.Combine(stage,"Uninstall.exe"));
        string old=stage+".old";
        if(Directory.Exists(root))Directory.Move(root,old);
        try{
            Directory.Move(stage,root);
            foreach(var folder in places)Shortcut(Link(folder));
            Shortcut(previewLink,true);
            using(var key=Registry.CurrentUser.CreateSubKey(Key)){
                key.SetValue("DisplayName",Name);
                key.SetValue("DisplayIcon",exe);
                key.SetValue("InstallLocation",root);
                key.SetValue("UninstallString","\""+remove+"\" /remove");
                key.SetValue("NoModify",1);key.SetValue("NoRepair",1);
                key.SetValue("DisplayVersion",Build.Version);
            }
        }catch{
            if(Directory.Exists(root))Directory.Move(root,stage);
            if(Directory.Exists(old))Directory.Move(old,root);
            throw;
        }
        if(Directory.Exists(old)){
            try{ClearPackage(old);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        if(!automatic)Process.Start(exe,test?"--preview":"");
    }
    static ZipArchive Payload(){
        return new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("install.zip"));
    }
    static void ClearPackage(string path){
        // Only remove files named by the package. Keep unknown files and the separate user profile.
        using(var zip=Payload()){
            foreach(var entry in zip.Entries){
                if(entry.Name.Length==0)continue;
                string file=Path.GetFullPath(Path.Combine(path,entry.FullName));
                if(!file.StartsWith(path+"\\",StringComparison.OrdinalIgnoreCase))throw new IOException();
                if(File.Exists(file))File.Delete(file);
            }
        }
        File.Delete(Path.Combine(path,"Uninstall.exe"));
        foreach(string dir in new[]{"ui","scripts",""}){
            string folder=Path.Combine(path,dir);
            if(Directory.Exists(folder)&&!Directory.EnumerateFileSystemEntries(folder).Any())Directory.Delete(folder);
        }
    }
    static void Uninstall(){
        if(!Ask("CartãoFácil Desktop과 바로가기를 제거할까요?\n\n저장한 명단, 기본 문구와 WhatsApp 로그인 정보는 PC에 남습니다.\n이 PC를 다른 사람이 사용한다면 먼저 WhatsApp에서 로그아웃하세요."))return;
        string copy=Path.Combine(Path.GetTempPath(),"CartaoFacil-"+Guid.NewGuid().ToString("N")+".exe");
        File.Copy(Application.ExecutablePath,copy);
        Process.Start(copy,"/finish");
    }
    [STAThread] static int Main(string[] args){
        Application.EnableVisualStyles();
        bool automatic=args.Length>0&&args[0]=="/update";
        try{
            if(automatic){
                int pid;
                if(args.Length!=2||!int.TryParse(args[1],out pid)||pid<=0)return 4;
                try{using(var parent=Process.GetProcessById(pid)){
                    if(!parent.WaitForExit(30000))return 4;
                }}catch(ArgumentException){}
            }
            using(var mutex=new Mutex(false,@"Local\CartaoFacil.Desktop.Setup")){
                try{if(!mutex.WaitOne(4000))return 2;}catch(AbandonedMutexException){}
                try{
                    if(automatic){
                        using(var app=new Mutex(false,@"Local\CartaoFacil.Desktop.v2")){
                            try{if(!app.WaitOne(0))return 5;}catch(AbandonedMutexException){}
                            try{
                                Version current;
                                if(!File.Exists(exe)||!File.Exists(remove)||
                                   !Version.TryParse(FileVersionInfo.GetVersionInfo(exe).FileVersion,out current)||
                                   current>=new Version(Build.Version+".0"))return 6;
                                Install(false,true);
                                return 0;
                            }finally{app.ReleaseMutex();}
                        }
                    }
                    if(Process.GetProcessesByName("CartaoFacil").Any())throw new Exception("CartãoFácil Desktop을 닫은 뒤 다시 시도하세요.");
                    if(args.Contains("/finish")){
                        if(!File.Exists(remove)||!File.ReadAllBytes(remove).SequenceEqual(File.ReadAllBytes(Application.ExecutablePath)))return 3;
                        foreach(var place in places)File.Delete(Link(place));
                        File.Delete(previewLink);
                        ClearPackage(root);
                        Registry.CurrentUser.DeleteSubKey(Key,false);
                    }else if(args.Contains("/remove")||Application.ExecutablePath.Equals(remove,StringComparison.OrdinalIgnoreCase))Uninstall();
                    else Install(args.Contains("/install-preview"),false);
                }finally{mutex.ReleaseMutex();}
            }
            return 0;
        }catch(Exception e){if(!automatic)MessageBox.Show(e.Message,Name);return 1;}
    }
}
