using System;
using System.Collections.Generic;
using System.Linq;
using System.Drawing;
using System.Drawing.Imaging;
using System.Threading;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Text;
using System.IO;

partial class Friends {
    // No keyboard input or clicks. Wheel events go only to the contact-list control.
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern bool PostMessage(IntPtr h,uint id,IntPtr w,IntPtr l);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h,out Rect r);
    [DllImport("user32.dll")] static extern uint GetDpiForWindow(IntPtr h);
    int S(int n){return (int)Math.Round(n*scale);}
    double scale;
    public volatile bool Stop;
    void Poll(){if(Stop)throw new OperationCanceledException();Check();}
    void Wheel(int ticks){
        Check();Rect r;
        if(!GetWindowRect(list,out r)||!PostMessage(list,0x020A,new IntPtr((ticks*120)<<16),
           new IntPtr(((r.Y+H/2)<<16)|((r.X+W/2)&65535))))throw new Exception("친구 목록을 이동할 수 없습니다.");
    }
    // Row signatures use the dark text in the list, ignoring hover shading.
    // Never persist screen frames, avatars or status text.
    int[] Signature(Bitmap b){
        int[] sig=new int[H];
        var data=b.LockBits(new Rectangle(0,0,W,H),ImageLockMode.ReadOnly,PixelFormat.Format32bppRgb);
        try{
            byte[] pixels=new byte[data.Stride*H];Marshal.Copy(data.Scan0,pixels,0,pixels.Length);
            for(int y=0;y<H;y++){
                int hash=0;
                for(int x=S(69);x<Math.Min(W-S(14),S(260));x++)
                    if(pixels[y*data.Stride+4*x+1]<150)hash=unchecked(hash*31+x);
                sig[y]=hash;
            }
        }finally{b.UnlockBits(data);}
        return sig;
    }
    int Shift(int[] a,int[] b){
        double best=0;int shift=-1;
        for(int d=0;d<H-S(92);d++){
            int same=0,total=0;
            for(int y=S(6);y<H-d-S(6);y++){
                int av=a[y+d],bv=b[y];if(av==0&&bv==0)continue;
                if(av==bv)same++;
                total++;
            }
            if(total<12)continue;
            double score=(double)same/total;
            if(score>best){best=score;shift=d;}
        }
        if(best<.72)throw new Exception("스크롤 겹침을 확인할 수 없습니다 ("+Math.Round(best*100)+"%). 친구 목록을 그대로 두고 다시 시도하세요.");
        return shift;
    }
    void Rewind(){
        for(int i=0;i<65;i++){
            int[] before;using(var frame=Frame())before=Signature(frame);
            Wheel(12);Thread.Sleep(175);
            using(var next=Frame())if(Signature(next).SequenceEqual(before))return;
        }
        throw new Exception("맨 위로 이동할 수 없습니다.");
    }
    int Heading(Bitmap frame,int expected){
        int z=H>1800?1:2;
        using(var left=frame.Clone(new Rectangle(0,0,Math.Min(W,S(205)),H),PixelFormat.Format32bppRgb)){
            foreach(var line in Read(left,z).Lines){
                var start=line.Words.First().BoundingRect;
                if(Math.Abs(start.X/z-S(20))>S(6))continue;
                if(!Regex.IsMatch(line.Text,@"(?<!\d)"+expected+@"(?!\d)"))continue;
                return (int)Math.Round((start.Y+start.Height/2)/z)+S(40);
            }
        }
        return -1;
    }
    Bitmap Name(Bitmap b,int center){
        int x0=S(68),width=Math.Min(W-S(14)-x0,S(440));
        int first=999,last=-1;
        for(int y=center-S(19);y<center+S(10);y++){
            for(int x=x0;x<x0+width;x++){
                if(b.GetPixel(x,y).G>=150)continue;
                first=Math.Min(first,y);last=Math.Max(last,y);break;
            }
        }
        // In two-line rows the bold name is 9px above the centre.
        bool two=first<center-S(10)||last-first>S(17);
        int mid=center-(two?S(9):0);
        return b.Clone(new Rectangle(x0,mid-S(9),width,S(18)),PixelFormat.Format32bppRgb);
    }
    public class Entry {
        public string name;public bool review;public string strip;
    }
    Windows.Media.Ocr.OcrEngine latin=Windows.Media.Ocr.OcrEngine.TryCreateFromLanguage(new Windows.Globalization.Language("pt-BR"));
    string[] Recognize(List<Bitmap> strips,int zoom,bool support=false,bool roman=false){
        int pitch=S(36),margin=S(support?65:10);
        using(var page=new Bitmap(strips[0].Width+2*margin,pitch*strips.Count,PixelFormat.Format32bppRgb)){
            using(var g=Graphics.FromImage(page)){
                g.Clear(Color.White);
                using(var f=new Font("Malgun Gothic",S(13),FontStyle.Bold,GraphicsUnit.Pixel)){
                    for(int i=0;i<strips.Count;i++){
                        if(support)g.DrawString(roman?"Nome":"친구 이름",f,Brushes.Black,S(4),pitch*i+S(9));
                        g.DrawImageUnscaled(strips[i],margin,pitch*i+S(9));
                    }
                }
            }
            var text=Enumerable.Range(0,strips.Count).Select(i=>new StringBuilder()).ToArray();
            var right=new double[strips.Count];
            foreach(var word in Read(page,zoom,roman?latin:null).Lines.SelectMany(l=>l.Words).OrderBy(w=>w.BoundingRect.X)){
                var r=word.BoundingRect;
                if(r.X/zoom<margin-2)continue;
                int i=(int)((r.Y+r.Height/2)/zoom/pitch);
                if(i<0||i>=text.Length)continue;
                if(text[i].Length!=0 && r.X/zoom-right[i]>2.65*scale)text[i].Append(' ');
                right[i]=(r.X+r.Width)/zoom;
                text[i].Append(word.Text);
            }
            return text.Select(t=>t.ToString().Trim().Normalize()).ToArray();
        }
    }
    static string Encode(Bitmap b){
        using(var stream=new MemoryStream()){
            b.Save(stream,ImageFormat.Png);return Convert.ToBase64String(stream.ToArray());
        }
    }
    public List<Entry> Scan(int expected,Action<string> update){
        scale=GetDpiForWindow(root)/96.0;
        if(scale<1||scale>2)throw new Exception("화면 배율은 100~200%에서 지원합니다.");
        int pitch=S(56),step=Math.Max(1,Math.Min(5,(H-S(160))/S(130)));
        var strips=new List<Bitmap>();
        try{
            update("친구 목록 시작 위치 확인 중");Rewind();
            int center=-1,offset=0,still=0,pages=0;
            int[] previous=null;
            try{
                for(;pages<500;pages++){
                    Poll();
                    using(var b=Frame()){
                        var sig=Signature(b);
                        if(previous!=null){
                            int moved=Shift(previous,sig);
                            offset+=moved;still=moved==0?still+1:0;
                        }
                        previous=sig;
                        if(center<0){
                            int y=Heading(b,expected);
                            if(y>0)center=y+offset;
                            else if(pages>=5||still>0)throw new Exception("친구 "+expected+"명 제목을 찾지 못했습니다. 표시된 친구 수와 친구 탭을 확인하세요.");
                        }
                        if(center>=0){
                            int next=center+pitch*strips.Count-offset;
                            if(next<S(21)&&strips.Count<expected)throw new Exception("친구 목록의 행이 건너뛰어졌습니다.");
                            while(next<=H-S(21)&&strips.Count<expected){
                                strips.Add(Name(b,next));next+=pitch;
                            }
                            update("친구 이름 수집   "+strips.Count+" / "+expected+"   ·   "+(pages+1)+" 화면");
                            if(still>=2){
                                int gap=H-(next-pitch);
                                if(strips.Count!=expected||gap<S(21)||gap>S(80))
                                    throw new Exception("마지막 위치 불일치 · "+strips.Count+"행 / 여백 "+gap+" px");
                                break;
                            }
                        }
                    }
                    Wheel(-step);Thread.Sleep(235);
                }
                if(still<2||strips.Count!=expected)throw new Exception("끝까지 확인하지 못했습니다.");
            }finally{Rewind();}
            var entries=new List<Entry>();
            for(int i=0;i<strips.Count;i+=12){
                if(Stop)throw new OperationCanceledException();
                var batch=strips.Skip(i).Take(12).ToList();
                var high=Recognize(batch,4);var low=Recognize(batch,3);
                var small=Recognize(batch,2,true);
                var medium=Recognize(batch,3,true);
                var pt=Recognize(batch,3,true,true);
                for(int j=0;j<batch.Count;j++){
                    var options=new[]{small[j],medium[j],low[j],high[j]};
                    bool korean=options.Any(n=>Regex.IsMatch(n,"[가-힣]"));
                    if(!korean&&latin!=null)options=new[]{pt[j],pt[j],small[j],medium[j],low[j],high[j]};
                    var choices=options.Where(s=>s.Length>0).GroupBy(n=>n)
                        .OrderByDescending(g=>g.Count()).ThenByDescending(g=>g.Key.Count(c=>c==' ')).ToArray();
                    string name=choices.Length==0?"":choices[0].Key;
                    entries.Add(new Entry{name=name,review=options.Distinct().Count()>1||name==""||name.Contains("…")||name.EndsWith("..."),strip=Encode(batch[j])});
                }
                update("Windows 문자 인식   "+entries.Count+" / "+expected);
            }
            return entries;
        }finally{foreach(var b in strips)b.Dispose();}
    }
}
