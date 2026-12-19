using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Windows.Forms;
using System.Security.Cryptography;

class Manager : Form {
    static string Dir = AppDomain.CurrentDomain.BaseDirectory;
    static string KeyFile = Path.Combine(Dir, "issuer.dpapi");
    static string History = Path.Combine(Dir, "licencias.tsv");
    static string Sign(string id) {
        if (!Regex.IsMatch(id, @"\ATT(-[A-F0-9]{4}){6}\z")) throw new Exception("Pegá el identificador completo que muestra TallerTech.");
        if (!File.Exists(KeyFile)) throw new Exception("Falta issuer.dpapi en la carpeta privada.");
        byte[] raw = ProtectedData.Unprotect(File.ReadAllBytes(KeyFile),null,DataProtectionScope.CurrentUser);
        try {
            using(var key=CngKey.Import(raw,CngKeyBlobFormat.EccPrivateBlob))
            using(var signer=new ECDsaCng(key)) {
                signer.HashAlgorithm=CngAlgorithm.Sha256;
                byte[] data=Encoding.UTF8.GetBytes("TallerTech.Desktop.v1/permanent/"+id);
                return "TTD1."+Convert.ToBase64String(signer.SignData(data)).TrimEnd('=').Replace('+','-').Replace('/','_');
            }
        } finally {Array.Clear(raw,0,raw.Length);}
    }
    Color blue=Color.FromArgb(26,114,221);
    Label Caption(string text,int top,int size) {
        var label=new Label {Text=text,Left=30,Top=top,Width=540,Height=size+20,Font=new Font("Segoe UI",size,FontStyle.Bold)};
        Controls.Add(label); return label;
    }
    TextBox Field(int top,int height) {
        var box=new TextBox {Left=32,Top=top,Width=528,Height=height,Multiline=height>35,BackColor=Color.FromArgb(22,40,63),ForeColor=Color.White,Font=new Font("Consolas",12),BorderStyle=BorderStyle.FixedSingle};
        Controls.Add(box);return box;
    }
    Button ActionButton(string text,int x,int top,int width) {
        var button=new Button {Left=x,Top=top,Width=width,Height=42,FlatStyle=FlatStyle.Flat,BackColor=blue,Text=text,Cursor=Cursors.Hand};
        button.FlatAppearance.BorderSize=0; Controls.Add(button);return button;
    }
    Manager() {
        Text="TallerTech License Manager"; Font=new Font("Segoe UI",10);
        BackColor=Color.FromArgb(10,21,36);ForeColor=Color.White;
        ClientSize=new Size(594,545);FormBorderStyle=FormBorderStyle.FixedSingle;
        MaximizeBox=false;StartPosition=FormStartPosition.CenterScreen;
        Caption("TALLERTECH    /    USO PRIVADO",23,10).ForeColor=Color.SkyBlue;
        Caption("Licencia permanente de escritorio",50,19);
        Caption("Nombre del taller o referencia interna",108,10);
        var client=Field(136,26);client.MaxLength=100;
        Caption("Identificador del equipo",183,10);
        var machine=Field(210,26);machine.CharacterCasing=CharacterCasing.Upper;
        var issue=ActionButton("Generar licencia para este equipo",32,263,528);
        Caption("Licencia para enviar al cliente",331,10);
        var code=Field(360,72);code.ReadOnly=true;
        var copy=ActionButton("Copiar licencia",32,450,254);
        var history=ActionButton("Ver historial",302,450,258);
        history.BackColor=Color.FromArgb(36,59,88);
        var status=Caption("Solo compartí la licencia y el instalador.",505,9);
        status.ForeColor=Color.SkyBlue;
        client.TextChanged+=delegate{code.Clear();};
        machine.TextChanged+=delegate{code.Clear();};
        issue.Click+=delegate{
            try {
                string name=client.Text.Trim(),id=machine.Text.Trim();
                if(name.Length<2 || Regex.IsMatch(name,@"[\t\r\n]")) throw new Exception("Escribí el nombre del taller.");
                string value=Sign(id);
                File.AppendAllText(History,DateTime.Now.ToString("s")+"\t"+name+"\t"+id+"\t"+value+Environment.NewLine,Encoding.UTF8);
                code.Text=value;status.Text="Licencia guardada en el historial local.";
            } catch(Exception ex){MessageBox.Show(ex.Message,Text);}
        };
        copy.Click+=delegate{
            if(code.Text.Length==0){status.Text="Primero generá una licencia.";return;}
            try{Clipboard.SetText(code.Text);status.Text="Licencia copiada.";}
            catch{code.Focus();code.SelectAll();status.Text="Presioná Ctrl+C para copiar.";}
        };
        history.Click+=delegate{
            if(!File.Exists(History)){status.Text="Todavía no emitiste licencias.";return;}
            var list=new Form{Text="Historial de licencias",Width=920,Height=480,StartPosition=FormStartPosition.CenterParent};
            list.Controls.Add(new TextBox{Dock=DockStyle.Fill,Multiline=true,ReadOnly=true,WordWrap=false,ScrollBars=ScrollBars.Both,Font=new Font("Consolas",10),Text=File.ReadAllText(History)});
            list.ShowDialog(this);
        };
    }
    [STAThread] static void Main(string[] args) {
        if(args.Length==2 && args[0]=="/sign") {
            try {Console.Write(Sign(args[1]));} catch(Exception ex){Console.Error.Write(ex.Message); Environment.ExitCode=1;}
            return;
        }
        Application.EnableVisualStyles(); Application.Run(new Manager());
    }
}
