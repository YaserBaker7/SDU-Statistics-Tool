; Inno Setup Script for SDU Statistics & Data Analysis Exam Tool
; Generates a self-contained Windows Setup Installer & Uninstaller

#define MyAppName "SDU Statistics & Data Analysis Exam Tool"
#define MyAppShortName "SDU Statistics Tool"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "YaserBaker7"
#define MyAppURL "https://github.com/YaserBaker7/SDU-Statistics-Tool"
#define MyAppExeName "SDU_Statistics_Tool.exe"

[Setup]
AppId={{6D3F8A12-5C94-4E71-9A2B-1F8E4C7D2B35}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={autopf}\{#MyAppShortName}
DisableProgramGroupPage=yes
OutputDir=Output
OutputBaseFilename=SDU-Statistics-Tool-Setup-v{#MyAppVersion}
SetupIconFile=assets\app_icon.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
UninstallDisplayIcon={app}\{#MyAppExeName}
UninstallDisplayName={#MyAppName}

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: checkedonce

[Files]
; Self-contained PyInstaller onedir bundle (built into dist_exe\SDU_Statistics_Tool\)
Source: "dist_exe\SDU_Statistics_Tool\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#MyAppShortName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\{#MyAppShortName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppShortName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{localappdata}\SDUStatisticsTool"
