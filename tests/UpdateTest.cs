using System;
using System.IO;
using System.Text;
using System.Security.Cryptography;

static class UpdateTest {
    static byte[] Fixture(string url,int maximum){
        if(url.EndsWith("/latest"))return Encoding.UTF8.GetBytes("{\"tag_name\":\"v"+Build.Version+"\",\"draft\":false,\"prerelease\":false}");
        return File.ReadAllBytes(Path.Combine("dist",Path.GetFileName(url)));
    }
    static void Reject(Func<string,int,byte[]> get){
        try{Updates.Check(new Version("1.0.0"),get);}
        catch(InvalidDataException){return;}
        catch(CryptographicException){return;}
        throw new Exception("Invalid update accepted");
    }
    static void Main(string[] args){
        var before=new Version("2.2.0");
        var current=new Version(Build.Version);
        if(args.Length==1&&args[0]=="--live"){
            var live=Updates.Check(before,Updates.Download);
            if(live==null||live.Number!=current)throw new Exception("Unexpected release");
            Console.WriteLine("Verified GitHub release "+live.Number+" without launching installer");
            return;
        }
        if(Updates.Check(before,Fixture).Number!=current)throw new Exception("Missing update");
        if(Updates.Check(current,Fixture)!=null||Updates.Check(new Version("99.0.0"),Fixture)!=null)throw new Exception("Reinstall or downgrade");
        foreach(string suffix in new[]{"SHA256SUMS","SHA256SUMS.sig",".exe"}){
            Reject((url,max)=>{byte[] data=Fixture(url,max);if(url.EndsWith(suffix))data[0]^=1;return data;});
        }
        foreach(string changed in new[]{"\"draft\":true","\"prerelease\":true","\"tag_name\":\"v3.0.0-beta\"","\"tag_name\":\"v3.0.0\""}){
            Reject((url,max)=>{
                if(!url.EndsWith("/latest"))return Fixture(url,max);
                return Encoding.UTF8.GetBytes("{"+(changed.Contains("tag_name")?changed:"\"tag_name\":\"v"+Build.Version+"\"")+","+
                    (changed.Contains("draft")?changed:"\"draft\":false")+","+(changed.Contains("prerelease")?changed:"\"prerelease\":false")+"}");
            });
        }
        Console.WriteLine("PASS verified upgrade, same version, downgrade, bad checksum, signature, file, draft, prerelease, invalid and mismatched tags");
    }
}
