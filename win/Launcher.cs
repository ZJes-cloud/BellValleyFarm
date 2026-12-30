using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("孢绒绒 · 风铃谷 3.6.4 · 邻里花园")]
[assembly: AssemblyProduct("风铃谷 3.6.4 · 邻里花园")]
[assembly: AssemblyDescription("每用户安装与桌面启动器")]
[assembly: AssemblyVersion("3.6.4.0")]
[assembly: AssemblyFileVersion("3.6.4.0")]

internal static class ValleyTrial
{
    internal static string EdgePath()
    {
        string[] roots = {
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetEnvironmentVariable("ProgramW6432"),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData)
        };
        foreach (string root in roots)
        {
            if (String.IsNullOrEmpty(root)) continue;
            string path = Path.Combine(root, @"Microsoft\Edge\Application\msedge.exe");
            if (File.Exists(path)) return path;
        }
        throw new FileNotFoundException("电脑上未找到 Microsoft Edge。请在安装 Edge 后重新启动试玩版。");
    }

    // The stable file URL and private browser profile keep saves across upgrades.
    internal static string Prepare(string folder)
    {
        Directory.CreateDirectory(folder);
        string target = Path.Combine(folder, "game.html");
        string tmp = Path.Combine(folder, Guid.NewGuid().ToString("N") + ".tmp");
        try
        {
            using (Stream payload = typeof(ValleyTrial).Assembly.GetManifestResourceStream("game.html"))
            {
                if (payload == null || payload.Length == 0)
                    throw new InvalidDataException("未找到内置游戏。请重新获取完整的试玩版。");
                using (FileStream output = new FileStream(tmp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                {
                    payload.CopyTo(output);
                    output.Flush(true);
                }
            }
            if (File.Exists(target)) File.Replace(tmp, target, null);
            else File.Move(tmp, target);
        }
        finally
        {
            if (File.Exists(tmp)) File.Delete(tmp);
        }
        return target;
    }

    internal static ProcessStartInfo LaunchInfo(string folder,string lan="")
    {
        string edge = EdgePath();
        string file = Prepare(folder);
        string profile = Path.Combine(folder, "Browser");
        string options = "--user-data-dir=\"" + profile + "\" --app=\"" + new Uri(file).AbsoluteUri + "#desktop" + lan +
            "\" --no-first-run --no-default-browser-check --start-maximized";
        return new ProcessStartInfo(edge, options) {
            UseShellExecute = false, WorkingDirectory = folder, WindowStyle = ProcessWindowStyle.Normal
        };
    }

}

