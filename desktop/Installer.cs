using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

class Installer {
    const string Name = "TallerTech Manager";
    const string Key = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\TallerTechManager";
    static string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", Name);
    static string exe = Path.Combine(root,"TallerTechManager.exe");
    static string helper = Path.Combine(root,"Desinstalar.exe");
    static string[] links = {
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),Name+".lnk"),
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),Name+".lnk")
    };
    static Stream Resource(string name) {
        return Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
    }
    [STAThread]
    static int Main(string[] args) {
        bool silent = Array.IndexOf(args,"/S") >= 0;
        Application.EnableVisualStyles();
        try {
#if REMOVE
            if(MessageBox.Show("¿Desinstalar TallerTech Manager? Los datos del taller se conservarán.",Name,MessageBoxButtons.YesNo)!=DialogResult.Yes) return 0;
            using(var reader = new StreamReader(Resource("files"))) {
                string file;
                while((file=reader.ReadLine())!=null) File.Delete(Path.Combine(root,file));
            }
            foreach(string link in links) File.Delete(link);
            Registry.CurrentUser.DeleteSubKeyTree(Key,false);
            MessageBox.Show("Programa desinstalado. Los datos del taller y el desinstalador se conservaron.",Name);
#else
            if(!silent && MessageBox.Show("¿Instalar TallerTech Manager para este usuario de Windows?\n\n"+root+"\n\nCerrá el programa antes de actualizar.",Name,MessageBoxButtons.OKCancel)!=DialogResult.OK) return 0;
            bool verify = Array.IndexOf(args,"/verify") >= 0;
            if(verify) root=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"check-"+Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(root);
            if(!verify && File.Exists(exe)) using(File.Open(exe,FileMode.Open,FileAccess.ReadWrite,FileShare.None)) {}
            using(var form=new Form())
            using(var zip=new ZipArchive(Resource("app"),ZipArchiveMode.Read)) {
                form.Text=Name;
                form.StartPosition=FormStartPosition.CenterScreen;
                form.ControlBox=false;
                form.Width=440; form.Height=115;
                var label=new Label {Left=20,Top=12,Width=390,Text="Instalando el programa…"};
                var bar=new ProgressBar {Left=20,Top=40,Width=380,Maximum=zip.Entries.Count};
                form.Controls.Add(label);form.Controls.Add(bar);
                if(!silent) form.Show();
                foreach(var item in zip.Entries) {
                    string target=Path.GetFullPath(Path.Combine(root,item.FullName));
                    if(!target.StartsWith(root+@"\",StringComparison.OrdinalIgnoreCase)) throw new IOException("Ruta inválida.");
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    if(item.Name.Length>0) item.ExtractToFile(target,true);
                    bar.Value++;
                    Application.DoEvents();
                }
            }
            if(verify) { Console.WriteLine(root); return 0; }
            using(var output=File.Create(helper)) using(var input=Resource("remove")) input.CopyTo(output);
            dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
            foreach(string link in links) {
                dynamic shortcut=shell.CreateShortcut(link);
                shortcut.TargetPath=exe;
                shortcut.WorkingDirectory=root;
                shortcut.Save();
            }
            using(var reg=Registry.CurrentUser.CreateSubKey(Key)) {
                reg.SetValue("DisplayName",Name);
                reg.SetValue("DisplayIcon",exe);
                reg.SetValue("UninstallString","\""+helper+"\"");
                reg.SetValue("NoModify",1);reg.SetValue("NoRepair",1);
            }
            if(!silent && MessageBox.Show("Instalación completa. ¿Abrir TallerTech Manager?",Name,MessageBoxButtons.YesNo)==DialogResult.Yes) System.Diagnostics.Process.Start(exe);
#endif
            return 0;
        } catch(Exception e) {
            if(!silent) MessageBox.Show(e.Message,Name,MessageBoxButtons.OK,MessageBoxIcon.Error);
            Console.Error.WriteLine(e.Message);
            return 1;
        }
    }
}
