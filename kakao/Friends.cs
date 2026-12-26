using System;
using System.Text;
using System.Drawing;
using System.Drawing.Imaging;
using System.Windows.Forms;
using System.Runtime.InteropServices;
using System.Diagnostics;
using System.Collections.Generic;
using System.Threading;
using System.Linq;
using Windows.Media.Ocr;
using Windows.Globalization;
using Windows.Graphics.Imaging;

partial class Friends {
    delegate bool WindowProc(IntPtr h,IntPtr param);
    [StructLayout(LayoutKind.Sequential)] struct Rect {public int X,Y,R,B;}
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h,WindowProc proc,IntPtr param);
    [DllImport("user32.dll")] static extern bool EnumWindows(WindowProc proc,IntPtr param);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h,out Rect r);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h,StringBuilder sb,int max);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder sb,int max);
    [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h,IntPtr dc,uint flags);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    static string Label(IntPtr h,bool cls=false) {
        var s=new StringBuilder(128);
        if(cls)GetClassName(h,s,128);else GetWindowText(h,s,128);
        return s.ToString();
    }
    IntPtr root,list;
    uint pid;
    public int W,H;
    public OcrEngine engine=OcrEngine.TryCreateFromLanguage(new Language("ko-KR"));
    public Friends(){
        if(engine==null)throw new Exception("Windows 한국어 OCR이 필요합니다.");
        var found=new List<IntPtr>();
        EnumWindows(delegate(IntPtr h,IntPtr p){
            if(!IsWindowVisible(h)||IsIconic(h))return true;
            string title=Label(h);
            if(title!="KakaoTalk"&&title!="카카오톡")return true;
            uint process;GetWindowThreadProcessId(h,out process);
            try{if(!Process.GetProcessById((int)process).ProcessName.Equals("KakaoTalk",StringComparison.OrdinalIgnoreCase))return true;}
            catch{return true;}
            EnumChildWindows(h,delegate(IntPtr child,IntPtr unused){
                if(IsWindowVisible(child)&&Label(child).StartsWith("ContactListCtrl_",StringComparison.Ordinal)){
                    root=h;pid=process;found.Add(child);
                }
                return true;
            },IntPtr.Zero);
            return true;
        },IntPtr.Zero);
        if(found.Count!=1)throw new Exception("PC 카카오톡 친구 탭을 열어 주세요. 목록 수 "+found.Count);
        list=found[0];Rect r;GetClientRect(list,out r);W=r.R;H=r.B;
        if(W<200||H<350)throw new Exception("카카오톡 친구 창을 더 크게 열어 주세요.");
    }
    void Check(){
        uint current;GetWindowThreadProcessId(list,out current);Rect r;
        if(pid!=current||!IsWindowVisible(list)||IsIconic(root)||!Label(list).StartsWith("ContactListCtrl_")||
            !GetClientRect(list,out r)||r.R!=W||r.B!=H)throw new Exception("친구 탭 또는 창 크기가 바뀌어 중단했습니다.");
    }
    public Bitmap Frame(){
        Check();
        var b=new Bitmap(W,H,PixelFormat.Format32bppRgb);
        using(var g=Graphics.FromImage(b)){
            var dc=g.GetHdc();
            try{if(!PrintWindow(list,dc,3))throw new Exception("친구 목록을 읽을 수 없습니다.");}
            finally{g.ReleaseHdc(dc);}
        }
        Check();return b;
    }
    public OcrResult Read(Bitmap b,int zoom,OcrEngine reader=null){
        using(var image=new Bitmap(b.Width*zoom,b.Height*zoom,PixelFormat.Format32bppRgb)){
            using(var g=Graphics.FromImage(image)){
                g.Clear(Color.White);
                g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
                g.DrawImage(b,0,0,image.Width,image.Height);
            }
            byte[] bytes=new byte[image.Width*image.Height*4];
            var data=image.LockBits(new Rectangle(0,0,image.Width,image.Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppRgb);
            try{Marshal.Copy(data.Scan0,bytes,0,bytes.Length);}finally{image.UnlockBits(data);}
            using(var writer=new Windows.Storage.Streams.DataWriter()){
                writer.WriteBytes(bytes);
                using(var pixels=SoftwareBitmap.CreateCopyFromBuffer(writer.DetachBuffer(),BitmapPixelFormat.Bgra8,image.Width,image.Height)){
                    var op=(reader??engine).RecognizeAsync(pixels);
                    var timer=Stopwatch.StartNew();
                    while(op.Status==Windows.Foundation.AsyncStatus.Started){
                        if(timer.ElapsedMilliseconds>12000){op.Cancel();throw new TimeoutException();}
                        Thread.Sleep(8);
                    }
                    return op.GetResults();
                }
            }
        }
    }
}
