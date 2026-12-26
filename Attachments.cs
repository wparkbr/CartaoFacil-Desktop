using System;
using System.Collections.Generic;
using System.Collections.Specialized;
using System.IO;
using System.Linq;
using System.Windows.Forms;

// Only files explicitly picked in this session get a handle. Never accept a
// filesystem path from either web view or expose a path in the message text.
sealed class Attachments {
    sealed class Item {
        public string Path;
        public long Size;
        public DateTime Written;
    }
    readonly Dictionary<string,Item> files=new Dictionary<string,Item>();
    internal string Register(string path){
        var file=new FileInfo(path);
        if(!file.Exists)throw new Exception(Ui.T("선택한 파일을 열 수 없습니다.","Não foi possível abrir o arquivo selecionado."));
        foreach(var pair in files){
            var item=pair.Value;
            if(String.Equals(item.Path,file.FullName,StringComparison.OrdinalIgnoreCase)&&
                item.Size==file.Length&&item.Written==file.LastWriteTimeUtc)return pair.Key;
        }
        string key=Guid.NewGuid().ToString("N");
        files[key]=new Item{Path=file.FullName,Size=file.Length,Written=file.LastWriteTimeUtc};
        return key;
    }
    public object Pick(IWin32Window owner){
        using(var picker=new OpenFileDialog()){
            picker.Title=Ui.T("채팅창에 직접 첨부할 파일 선택","Selecionar arquivos para anexar na conversa");
            picker.Filter=Ui.T("사진, 영상, 문서|*.jpg;*.jpeg;*.png;*.gif;*.webp;*.mp4;*.mov;*.pdf;*.docx;*.xlsx;*.pptx;*.txt;*.hwp;*.hwpx|모든 파일|*.*","Fotos, vídeos e documentos|*.jpg;*.jpeg;*.png;*.gif;*.webp;*.mp4;*.mov;*.pdf;*.docx;*.xlsx;*.pptx;*.txt;*.hwp;*.hwpx|Todos os arquivos|*.*");
            picker.Multiselect=true;picker.CheckFileExists=true;
            picker.DereferenceLinks=false;picker.RestoreDirectory=true;
            if(picker.ShowDialog(owner)!=DialogResult.OK)return new {files=new object[0]};
            return new {files=picker.FileNames.Select(path=>new {key=Register(path),name=Path.GetFileName(path)}).ToArray()};
        }
    }
    internal StringCollection Resolve(string[] keys){
        if(keys==null||keys.Length==0)throw new Exception(Ui.T("파일을 먼저 선택하세요.","Selecione os arquivos primeiro."));
        var paths=new StringCollection();
        foreach(string key in keys.Distinct()){
            Item item;
            if(!files.TryGetValue(key,out item))throw new Exception(Ui.T("파일을 다시 선택하세요.","Selecione os arquivos novamente."));
            var file=new FileInfo(item.Path);
            if(!file.Exists||file.Length!=item.Size||file.LastWriteTimeUtc!=item.Written)
                throw new Exception(Ui.T("파일이 이동되거나 변경됐습니다. 문구 수정에서 다시 선택하세요.","Um arquivo foi movido ou modificado. Selecione-o novamente em Editar texto."));
            paths.Add(file.FullName);
        }
        return paths;
    }
    public object Copy(string[] keys){
        var paths=Resolve(keys);
        try{Clipboard.SetFileDropList(paths);}
        catch{throw new Exception(Ui.T("클립보드에 복사하지 못했습니다. 다시 시도하세요.","Não foi possível copiar. Tente novamente."));}
        return new {count=paths.Count};
    }
}
