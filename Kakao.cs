using System;
using System.Threading;
using System.Threading.Tasks;
using System.Linq;
using System.Text.RegularExpressions;

partial class Friends {
    public int DetectCount(){
        Ready();
        int z=H>1800?1:2;
        for(int page=0;page<6;page++){
            Poll();
            using(var frame=Frame())
            using(var left=frame.Clone(new System.Drawing.Rectangle(0,0,Math.Min(W,S(205)),H),System.Drawing.Imaging.PixelFormat.Format32bppRgb)){
                foreach(var line in Read(left,z).Lines){
                    var start=line.Words.First().BoundingRect;
                    if(Math.Abs(start.X/z-S(20))>S(6))continue;
                    var match=Regex.Match(Regex.Replace(line.Text,@"\s",""),@"^(?:친구|Friends?)[(]?(\d{1,4})[)]?$",RegexOptions.IgnoreCase);
                    if(match.Success){
                        int count=int.Parse(match.Groups[1].Value);
                        if(count>=1&&count<=1000)return count;
                    }
                }
            }
            Wheel(-3);Thread.Sleep(240);
        }
        return 0;
    }
}

partial class Desktop {
    volatile Friends reader;
    volatile string current;
    Friends prepared;
    Request target;
    DateTime expires;
    void CancelKakao(string id=null){
        if(id==null||id==current){
            current=null;
            var f=reader;if(f!=null)f.Stop=true;
        }
        if(id==null||target!=null&&id==target.id){target=null;prepared=null;}
    }
    async Task Kakao(Request job){
        if(current!=null)throw new Exception("진행 중인 작업을 먼저 마쳐 주세요.");
        bool send=job.action=="send";
        var prior=target;
        var checkedChat=prepared;
        if(send&&(preview||prior==null||prior.id!=job.ticket||DateTime.UtcNow>expires||
            prior.name!=job.name||prior.position!=job.position||prior.self!=job.self||
            String.IsNullOrWhiteSpace(job.text)||job.text.Length>4000))
            throw new Exception("전송할 수 없습니다. 채팅방을 다시 확인하세요.");
        if(job.action!="ping"){prepared=null;target=null;}
        current=job.id;
        var progress=new Progress<string>(text=>{if(current==job.id)Post(new {id=job.id,progress=text});});
        try{
            object result=await Task.Run<object>(()=>{
                using(var mutex=new Mutex(false,@"Local\CartaoFacil.Friends")){
                    try{if(!mutex.WaitOne(0))throw new Exception("카카오톡 친구 목록을 다른 창에서 사용 중입니다.");}
                    catch(AbandonedMutexException){}
                    try{
                        if(current!=job.id)throw new OperationCanceledException();
                        if(send){
                            try{return new {submitted=checkedChat.Submit(job.text)};}
                            catch{if(checkedChat.Attempted)return new {submitted=false}; throw;}
                        }
                        var f=reader=new Friends();
                        if(current!=job.id)throw new OperationCanceledException();
                        if(job.action=="ping")return new {done=true};
                        if(job.action=="count")return new {count=f.DetectCount()};
                        if(job.action=="profile")return new {profile=f.Profile()};
                        if(job.count<1||job.count>1000)throw new Exception("친구 수를 확인하세요.");
                        Action<string> report=((IProgress<string>)progress).Report;
                        if(job.action=="scan")return new {rows=f.Scan(job.count,report)};
                        if(job.action!="open"&&job.action!="prepare")throw new Exception("지원하지 않는 요청입니다.");
                        if(job.action=="prepare"&&job.self!=(job.position==0))throw new Exception("내 프로필을 다시 확인하세요.");
                        bool opened=f.OpenFriend(job.count,job.position,job.strip,job.name,report);
                        if(job.action=="open")return new {opened};
                        if(!opened)throw new Exception("채팅방 이름을 확인하지 못했습니다.");
                        f.Prepare();
                        return new {ready=true};
                    }finally{mutex.ReleaseMutex();}
                }
            });
            if(current!=job.id)return;
            if(job.action=="prepare"){
                target=job;prepared=reader;expires=DateTime.UtcNow.AddMinutes(5);
            }
            Post(new {id=job.id,result});
        }finally{if(current==job.id){current=null;reader=null;}}
    }
}
