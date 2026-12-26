using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

partial class Friends {
    IntPtr chat,editor;
    int rowY;
    bool own;
    string expectedTitle,source;
    [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr h);
    [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [DllImport("user32.dll",EntryPoint="SendMessageTimeoutW",CharSet=CharSet.Unicode)]
    static extern IntPtr SendText(IntPtr h,uint msg,IntPtr w,string value,uint flags,uint timeout,out IntPtr result);
    [DllImport("user32.dll",EntryPoint="SendMessageTimeoutW",CharSet=CharSet.Unicode)]
    static extern IntPtr ReadText(IntPtr h,uint msg,IntPtr w,StringBuilder value,uint flags,uint timeout,out IntPtr result);
    [DllImport("user32.dll",EntryPoint="SendMessageTimeoutW")]
    static extern IntPtr SetRange(IntPtr h,uint msg,IntPtr start,IntPtr end,uint flags,uint timeout,out IntPtr result);

    void ValidateTarget(){
        Check();
        if(chat==IntPtr.Zero||FindChat(expectedTitle)!=chat||!IsWindowEnabled(chat))
            throw new Exception("채팅방이 바뀌었습니다. 받는 사람을 다시 확인하세요.");
        int count=0;
        IntPtr candidate=IntPtr.Zero;
        EnumChildWindows(chat,delegate(IntPtr h,IntPtr unused){
            uint process;GetWindowThreadProcessId(h,out process);
            if(process==pid&&GetDlgCtrlID(h)==1006&&IsWindowVisible(h)&&IsWindowEnabled(h)&&
               String.Equals(Label(h,true),"RichEdit50W",StringComparison.OrdinalIgnoreCase)){
                candidate=h;count++;
            }
            return true;
        },IntPtr.Zero);
        if(count!=1||editor!=IntPtr.Zero&&editor!=candidate)
            throw new Exception("카카오톡 메시지 입력칸을 확인하지 못했습니다. 열린 채팅방을 확인하세요.");
        editor=candidate;
    }
    void ValidateRow(){
        using(var stream=new MemoryStream(Convert.FromBase64String(source)))
        using(var original=new Bitmap(stream))
        using(var frame=Frame())
        using(var current=own?OwnStrip(frame):Name(frame,rowY))VerifyName(original,current);
    }
    int Length(){
        IntPtr n;
        if(ReadText(editor,0x000E,IntPtr.Zero,null,0x22,1200,out n)==IntPtr.Zero)
            throw new Exception("입력칸 길이를 확인하지 못했습니다.");
        return n.ToInt32();
    }
    string Draft(){
        var buffer=new StringBuilder(10000);
        IntPtr n;
        if(ReadText(editor,0x000D,new IntPtr(buffer.Capacity),buffer,0x22,1200,out n)==IntPtr.Zero)
            throw new Exception("입력한 내용을 확인하지 못했습니다.");
        return buffer.ToString().Replace("\r\n","\n").Replace('\r','\n');
    }
    bool Placeholder(string value){
        if(value!="Enter a message"&&value!="메시지를 입력하세요."&&value!="메시지를 입력하세요")return false;
        // KakaoTalk exposes its gray input hint as RichEdit text. Never treat
        // a matching literal draft in the normal dark text color as empty.
        Rect r;
        if(!GetClientRect(editor,out r)||r.R<80||r.B<15||r.R>4096||r.B>4096)return false;
        using(var image=new Bitmap(r.R,r.B)){
            using(var g=Graphics.FromImage(image)){
                var dc=g.GetHdc();
                try{if(!PrintWindow(editor,dc,3))return false;}
                finally{g.ReleaseHdc(dc);}
            }
            int gray=0,dark=0;
            for(int y=0;y<Math.Min(S(35),r.B);y++)for(int x=0;x<Math.Min(S(230),r.R);x++){
                int v=image.GetPixel(x,y).G;
                if(v<105)dark++;
                else if(v<200)gray++;
            }
            return gray>25&&dark<=S(20);
        }
    }
    public void Prepare(){
        ValidateRow();
        ValidateTarget();
        if(Length()==0&&Draft()=="")return;
        if(Length()<=32&&Placeholder(Draft()))return;
        throw new Exception("작성 중인 글이 있거나 빈칸을 확인하지 못했습니다. 카카오톡에서 먼저 확인하세요.");
    }
    public bool Attempted;
    public bool Submit(string text){
        if(editor==IntPtr.Zero||String.IsNullOrWhiteSpace(text)||text.Length>4000||
           text.IndexOf('\0')>=0||text.Contains("\r"))throw new Exception("문구를 확인하세요. 최대 4,000자입니다.");
        Prepare();
        IntPtr result;
        // A literal WM_SETTEXT bypasses KakaoTalk's placeholder state. Type one
        // printable character first, then insert the rest as a single edit.
        bool prefix=char.IsControl(text[0])||char.IsSurrogate(text[0]);
        char first=prefix?' ':text[0];
        if(!PostMessage(editor,0x0102,new IntPtr((int)first),new IntPtr(1)))
            throw new Exception("입력을 시작하지 못했습니다.");
        Thread.Sleep(180);
        ValidateTarget();
        if(Draft()!=first.ToString())throw new Exception("첫 글자를 확인할 수 없어 전송하지 않았습니다. 카카오톡 입력칸을 확인하세요.");
        if(prefix&&SetRange(editor,0x00B1,IntPtr.Zero,new IntPtr(1),0x22,1200,out result)==IntPtr.Zero)
            throw new Exception("입력 위치를 확인하지 못했습니다.");
        string remaining=prefix?text:text.Substring(1);
        if(remaining.Length!=0&&SendText(editor,0x00C2,new IntPtr(1),remaining.Replace("\n","\r\n"),0x22,1500,out result)==IntPtr.Zero)
            throw new Exception("입력 결과를 확인할 수 없습니다. 카카오톡 입력칸을 확인하세요.");
        Thread.Sleep(140);
        ValidateTarget();
        if(Draft()!=text)throw new Exception("미리보기와 입력한 문구가 달라 전송하지 않았습니다. 입력칸을 확인하세요.");
        for(int key=16;key<=18;key++)if(GetAsyncKeyState(key)<0)throw new Exception("보조 키가 눌려 있어 전송하지 않았습니다. 입력칸을 확인하세요.");
        ValidateTarget();
        if(Draft()!=text)throw new Exception("문구가 변경되어 전송하지 않았습니다.");
        // Exactly one targeted keydown. Never retry on a timeout or ambiguous response.
        if(!PostMessage(editor,0x0100,new IntPtr(13),new IntPtr(0x001C0001)))
            throw new Exception("카카오톡에 전송 요청을 전달하지 못했습니다. 입력칸을 확인하세요.");
        Attempted=true;
        for(int i=0;i<40;i++){
            Thread.Sleep(100);
            ValidateTarget();
            if(Length()==0&&Draft()=="")return true;
            if(Length()<=32&&Draft()!=text&&Placeholder(Draft()))return true;
        }
        return false;
    }
}
