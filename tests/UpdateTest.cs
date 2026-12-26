using System;
using System.IO;
using System.Text;
using System.Security.Cryptography;
static class UpdateTest {
    static readonly string Tag="v"+Build.Version+"-beta";
    static byte[] Fixture(string url,int maximum){
        if(url.Contains("/releases?"))return Encoding.UTF8.GetBytes("[{\"tag_name\":\"v99.0.0\",\"draft\":false,\"prerelease\":false},{\"tag_name\":\""+Tag+"\",\"draft\":false,\"prerelease\":true}]");
        if(!url.Contains("/"+Tag+"/"))throw new Exception("Wrong channel");
        return File.ReadAllBytes(Path.Combine("dist",Path.GetFileName(url)));
    }
    static void Reject(Func<string,int,byte[]> get){
        try{Updates.Check(new Version("1.0.0"),get);}
        catch(InvalidDataException){return;}
        catch(CryptographicException){return;}
        throw new Exception("Unexpected update accepted");
    }
    static void Main(string[] args){
        var before=new Version("2.4.0");
        var current=new Version(Build.Version);
        if(args.Length==1&&args[0]=="--live"){
            var live=Updates.Check(before,Updates.Download);
            if(live==null||live.Number!=current)throw new Exception("Unexpected release");
            Console.WriteLine("Verified GitHub pre-release "+live.Number+" without launching installer");
            return;
        }
        if(Updates.Check(before,Fixture).Number!=current)throw new Exception("Missing update");
        if(Updates.Check(current,Fixture)!=null||Updates.Check(new Version("99.0.0"),Fixture)!=null)throw new Exception("Reinstall or downgrade");
        foreach(string suffix in new[]{"SHA256SUMS","SHA256SUMS.sig",".exe"}){
            Reject((url,max)=>{byte[] data=Fixture(url,max);if(url.EndsWith(suffix))data[0]^=1;return data;});
        }
        foreach(string changed in new[]{"draft","stable","invalid","mismatch","missing"}){
            Reject((url,max)=>{
                if(!url.Contains("/releases?"))return File.ReadAllBytes(Path.Combine("dist",Path.GetFileName(url)));
                string json=Encoding.UTF8.GetString(Fixture(url,max));
                if(changed=="draft")json=json.Replace("\"draft\":false","\"draft\":true");
                if(changed=="stable")json=json.Replace("\"prerelease\":true","\"prerelease\":false");
                if(changed=="invalid")json=json.Replace(Tag,"v3.0.0-rc");
                if(changed=="mismatch")json=json.Replace(Tag,"v3.0.0-beta");
                if(changed=="missing")json="[]";
                return Encoding.UTF8.GetBytes(json);
            });
        }
        Console.WriteLine("PASS beta selection, same version, downgrade, invalid checksum, signature, payload, draft, stable, wrong tag, mismatch, empty feed");
    }
}
