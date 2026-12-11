using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

namespace SduStatisticsLauncher
{
    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
            string baseDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd(
                Path.DirectorySeparatorChar,
                Path.AltDirectorySeparatorChar
            );
            string appDir = Path.Combine(baseDir, "app");
            string pythonwExe = Path.Combine(appDir, ".venv", "Scripts", "pythonw.exe");
            string entryScript = Path.Combine(appDir, "desktop_app.py");

            if (!File.Exists(pythonwExe) || !File.Exists(entryScript))
            {
                MessageBox.Show(
                    "Could not locate the local app environment:\n\n" +
                    pythonwExe + "\n\n" +
                    "Make sure SDU_Statistics_Tool.exe remains inside the Statistics Analysis Tool folder.",
                    "SDU Statistics & Data Analysis Exam Tool",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }

            string extraArgs = args.Length > 0 ? " " + string.Join(" ", args) : string.Empty;

            var psi = new ProcessStartInfo
            {
                FileName = pythonwExe,
                Arguments = "\"" + entryScript + "\"" + extraArgs,
                WorkingDirectory = baseDir,
                UseShellExecute = false,
                CreateNoWindow = true,
                WindowStyle = ProcessWindowStyle.Hidden
            };

            try
            {
                Process.Start(psi);
                return 0;
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Failed to launch SDU Statistics & Data Analysis Exam Tool:\n\n" + ex.Message,
                    "SDU Statistics & Data Analysis Exam Tool",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }
        }
    }
}
