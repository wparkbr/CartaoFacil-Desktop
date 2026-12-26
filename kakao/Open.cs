using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Text;
using System.Threading;

partial class Friends {
    void Ready(){
        scale=GetDpiForWindow(root)/96.0;
        if(scale<1||scale>2)throw new Exception("카카오톡 화면 배율을 확인하세요.");
        Rewind();Poll();
    }
    Bitmap OwnStrip(Bitmap b){
        // The personal profile sits above the first divider, outside the numbered list.
        int x=S(82),w=Math.Min(S(390),W-x-S(69));
        if(w<S(80))throw new Exception("카카오톡 창 너비를 늘려 주세요.");
        return b.Clone(new Rectangle(x,S(16),w,S(18)),PixelFormat.Format32bppRgb);
    }
    public Entry Profile(){
        Ready();
        using(var b=Frame())
        using(var strip=OwnStrip(b)){
            var batch=new List<Bitmap>{strip};
            var name=Recognize(batch,3,true)[0];
            if(String.IsNullOrWhiteSpace(name))name=Recognize(batch,2,true)[0];
            if(String.IsNullOrWhiteSpace(name))throw new Exception("본인 이름이 보이지 않습니다. 친구 탭의 상단 프로필을 확인하세요.");
            return new Entry{name=name,strip=Encode(strip),review=true};
        }
    }
    static void VerifyName(Bitmap a,Bitmap b){
        if(a.Width!=b.Width||a.Height!=b.Height)throw new Exception("창 너비나 배율이 달라졌습니다. 원래 크기로 되돌리거나 다시 읽어 주세요.");
        // Selection changes the row background and antialiasing. Require both
        // sets of dark strokes to have ink at the same coordinates.
        int ink=0,difference=0;
        for(int y=0;y<a.Height;y++)for(int x=0;x<a.Width;x++){
            int p=a.GetPixel(x,y).G,q=b.GetPixel(x,y).G;
            if(Math.Min(p,q)>=120)continue;
            ink++;
            if(Math.Max(p,q)>175)difference++;
        }
        if(ink<14||difference*100>ink*2)throw new Exception("원본 이름과 달라 열지 않았습니다. 목록이나 프로필을 다시 확인하세요.");
    }
    IntPtr FindChat(string name){
        IntPtr found=IntPtr.Zero,first=IntPtr.Zero;
        int matches=0;
        EnumWindows(delegate(IntPtr h,IntPtr ignored){
            uint process;GetWindowThreadProcessId(h,out process);
            if(h==root||process!=pid||!IsWindowVisible(h))return true;
            string title=Label(h).Trim().Normalize();
            if(title==name){matches++;found=h;}
            if(first==IntPtr.Zero&&!IsIconic(h)&&title.Length>0)first=h;
            return true;
        },IntPtr.Zero);
        return matches==1&&found==first?found:IntPtr.Zero;
    }
    public bool OpenFriend(int count,int index,string encoded,string name,Action<string> report){
        if(index<0||index>count||String.IsNullOrWhiteSpace(name)||name.Length>150||
          String.IsNullOrEmpty(encoded)||!encoded.StartsWith("iVBORw0KGgo")||encoded.Length>48000)
            throw new Exception("친구 정보가 올바르지 않습니다.");
        name=name.Trim().Normalize();
        Ready();
        int center=-1,offset=0;
        int[] previous=null;
        int step=Math.Max(1,Math.Min(5,(H-S(160))/S(130)));
        using(var ms=new MemoryStream(Convert.FromBase64String(encoded)))
        using(var reference=new Bitmap(ms)){
            for(int page=0;page<500;page++){
                Poll();
                using(var b=Frame()){
                    var sig=Signature(b);
                    if(previous!=null){
                        int moved=Shift(previous,sig);if(moved==0)break;
                        offset+=moved;
                    }
                    previous=sig;
                    if(index==0)center=S(26);
                    else if(center<0){
                        int first=Heading(b,count);
                        if(first>0)center=offset+first+(index-1)*S(56);
                        else if(page>=5)break;
                    }
                    int y=center-offset;
                    if(center>=0&&y>=S(21)&&y<=H-S(21)){
                        using(var actual=index==0?OwnStrip(b):Name(b,y)){
                            VerifyName(reference,actual);
                        }
                        report("원본 이름 확인 · 채팅방 여는 중…");
                        Thread.Sleep(75);
                        using(var check=Frame())
                        using(var actual=index==0?OwnStrip(check):Name(check,y)){
                            VerifyName(reference,actual);
                        }
                        // Only the verified friend control can receive this double-click.
                        // No input is sent to any chat window.
                        IntPtr pos=new IntPtr((y<<16)|S(94));
                        foreach(uint msg in new uint[]{0x201,0x202,0x203,0x202}){
                            Check();
                            if(!PostMessage(list,msg,new IntPtr(msg==0x202?0:1),pos))throw new Exception("친구를 열 수 없습니다.");
                        }
                        // Only the verified profile at position zero has a localized chat title.
                        for(int n=0;n<36;n++){
                            Thread.Sleep(100);
                            if(index!=0&&name=="나에게")return false;
                            expectedTitle=index==0?"나에게":name;
                            chat=FindChat(expectedTitle);
                            if(chat!=IntPtr.Zero){
                                rowY=y;own=index==0;source=encoded;
                                return true;
                            }
                        }
                        return false;
                    }
                }
                report("친구 위치 확인 중 · "+(page+1)+"번째 화면");
                Wheel(-step);Thread.Sleep(240);
            }
        }
        throw new Exception("친구 위치나 이름이 달라 열지 않았습니다. 친구 목록을 새로 읽어 주세요.");
    }
}
