using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

// Stable, pinnable Windows entry point. Theme selection stays in launch-guihang.mjs.
static class Guihang {
    [STAThread]
    static void Main() {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string node = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "nodejs", "node.exe");
        string script = Path.Combine(dir, "launch-guihang.mjs");
        try {
            if (!File.Exists(node) || !File.Exists(script)) throw new FileNotFoundException();
            using (Process.Start(new ProcessStartInfo(node, "\"" + script + "\"") {
                WorkingDirectory = dir, UseShellExecute = false, CreateNoWindow = true
            })) {}
        } catch (Exception) {
            MessageBox.Show("无法启动归航，请检查 Node.js 和启动脚本。", "ChatGPT · 归航",
                MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }
}
