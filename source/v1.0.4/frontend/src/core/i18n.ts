export type Language = 'ru' | 'en';

export function detectInitialLanguage(): Language {
  if (typeof navigator !== 'undefined') {
    const lang = (navigator.language || '').toLowerCase();
    if (lang.startsWith('ru') || lang.startsWith('be') || lang.startsWith('uk')) {
      return 'ru';
    }
    return 'en';
  }
  return 'ru';
}

export interface TranslationDictionary {
  appTitle: string;
  appSubtitle: string;
  gameVersion: string;
  buildId: string;
  compatibility: string;
  patchStatus: string;
  gamePathLabel: string;
  gamePathPlaceholder: string;
  browse: string;
  rescan: string;
  rescanTitle: string;
  flagSectionTitle: string;
  flagSubSwap: string;
  flagSubApplied: string;
  flagOriginal: string;
  flagRestored: string;
  restoreFlag: string;
  removePatch: string;
  safetyNote: string;
  diagnosticsToggle: string;
  tipsToggle: string;
  tipPath: string;
  tipCompat: string;
  tipSafety: string;
  tipRollback: string;
  authorLabel: string;
  authorName: string;
  authorWebsiteTitle: string;
  authorTelegramTitle: string;
  authorGithubTitle: string;
  statusReady: string;
  statusScanning: string;
  statusSpecifyFolder: string;
  statusPatched: string;
  statusGameRunning: string;
  statusIncompatible: string;
  compatNeedsFolder: string;
  compatCompatible: string;
  compatGameRunning: string;
  compatIncompatible: string;
  patchNeedsFolder: string;
  patchNotInstalled: string;
  patchInstalled: string;
  patchIncompatible: string;
  reasonMissingExe: string;
  reasonInvalidPe: string;
  reasonGameRunning: string;
  reasonMissingPatchResource: string;
  reasonHashMismatch: string;
  reasonCorruptBackup: string;
  toastInstallSuccess: string;
  toastUninstallSuccess: string;
  toastErrorPrefix: string;
  diagEnvironment: string;
  diagDistribution: string;
  diagDetection: string;
  diagTargetFile: string;
  diagOriginalSha: string;
  diagCurrentSha: string;
  diagBackupSha: string;
  diagLogTitle: string;
  minimize: string;
  restoreWindow: string;
  closeWindow: string;
  windowClosedTitle: string;
  windowClosedHint: string;
  reopenWindow: string;
  distSteam: string;
  distStandalone: string;
  distUnknown: string;
  detectSteam: string;
  detectRegistry: string;
  detectStandard: string;
  detectManual: string;
  detectSaved: string;
  detectNone: string;
  themeLight: string;
  themeDark: string;
  switchLang: string;
  gameRunningBadge: string;
  // Tooltips for all elements
  hintDragWindow: string;
  hintBrandBadge: string;
  hintLangButton: string;
  hintThemeLight: string;
  hintThemeDark: string;
  hintMinimize: string;
  hintClose: string;
  hintGameVersion: string;
  hintBuildId: string;
  hintPatchStatus: string;
  hintCompatibility: string;
  hintPathInput: string;
  hintBrowseButton: string;
  hintFlagOriginal: string;
  hintFlagArrow: string;
  hintFlagRestored: string;
  hintRestoreButton: string;
  hintRemoveButton: string;
  hintStatusLine: string;
  hintDiagnosticsButton: string;
  hintTipsButton: string;
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  ru: {
    appTitle: 'PCM 26 · Russian Flag Fix',
    appSubtitle: 'Восстановление национального флага российских гонщиков',
    gameVersion: 'Версия игры',
    buildId: 'Build ID',
    compatibility: 'Совместимость',
    patchStatus: 'Состояние патча',
    gamePathLabel: 'Папка игры',
    gamePathPlaceholder: 'Укажите корневую папку игры (PCM.exe)',
    browse: 'Обзор',
    rescan: 'Автопоиск',
    rescanTitle: 'Повторно просканировать библиотеки Steam, реестр и стандартные пути',
    flagSectionTitle: 'Национальный флаг',
    flagSubSwap: 'Fix Patch вернет удаленный разработчиками флаг российских гонщиков.',
    flagSubApplied: 'Триколор РФ применён',
    flagOriginal: 'Оригинал',
    flagRestored: 'После восстановления',
    restoreFlag: 'Восстановить флаг',
    removePatch: 'Удалить патч',
    safetyNote: 'Национальность, характеристики, сохранения и русификатор не изменяются.',
    diagnosticsToggle: 'Диагностика',
    tipsToggle: 'Подсказки',
    tipPath: 'Укажите корневую папку Pro Cycling Manager 26, в которой находится файл PCM.exe.',
    tipCompat: 'Перед установкой закрывайте игру и проверяйте статус совместимости и SHA-256.',
    tipSafety: 'Патч меняет только ресурс флага и не затрагивает сохранения, карьеру или русификатор.',
    tipRollback: 'При сбое срабатывает автооткат; удалить патч можно кнопкой «Удалить патч».',
    authorLabel: 'Разработчик:',
    authorName: 'Tin Niko',
    authorWebsiteTitle: 'Официальный сайт автора Tin Niko',
    authorTelegramTitle: 'Telegram-канал автора Tin Niko',
    authorGithubTitle: 'GitHub автора Tin Niko',
    statusReady: 'Готов к работе',
    statusScanning: 'Сканирование системы…',
    statusSpecifyFolder: 'Укажите корневую папку игры',
    statusPatched: 'Патч установлен и проверен (SHA-256)',
    statusGameRunning: 'Закройте Pro Cycling Manager 26 перед изменением файлов',
    statusIncompatible: 'Установка заблокирована',
    compatNeedsFolder: 'Ожидает папку',
    compatCompatible: 'К проверке',
    compatGameRunning: 'Игра запущена',
    compatIncompatible: 'Несовместима',
    patchNeedsFolder: 'Не проверен',
    patchNotInstalled: 'Не установлен',
    patchInstalled: 'Установлен',
    patchIncompatible: 'Недоступен',
    reasonMissingExe: 'В выбранной папке не найден исполняемый файл PCM 26.',
    reasonInvalidPe: 'Файл PCM.exe повреждён или не является исполняемым файлом Windows.',
    reasonGameRunning: 'Обнаружен запущенный процесс PCM.exe.',
    reasonMissingPatchResource:
      'Целевой ресурс флага (Gui/flags/rus.png или пакет патча) не найден в папке игры. Исходные файлы патча не вложены в проект.',
    reasonHashMismatch: 'Контрольная сумма SHA-256 не совпадает с ожидаемым состоянием.',
    reasonCorruptBackup: 'Контрольная запись патча отсутствует или повреждена.',
    toastInstallSuccess: 'Российский флаг восстановлен. SHA-256 подтверждён.',
    toastUninstallSuccess: 'Патч удалён. Оригинальные файлы не менялись.',
    toastErrorPrefix: 'Ошибка:',
    diagEnvironment: 'Среда',
    diagDistribution: 'Версия',
    diagDetection: 'Поиск',
    diagTargetFile: 'Целевой файл',
    diagOriginalSha: 'Исходный SHA-256',
    diagCurrentSha: 'Текущий SHA-256',
    diagBackupSha: 'Резервный SHA-256',
    diagLogTitle: 'Журнал проверок',
    minimize: 'Свернуть',
    restoreWindow: 'Развернуть окно',
    closeWindow: 'Закрыть',
    windowClosedTitle: 'SST Ξ NITOKIN — PCM 26 Russian Flag Fix',
    windowClosedHint: 'Окно утилиты закрыто.',
    reopenWindow: 'Открыть снова',
    distSteam: 'Steam',
    distStandalone: 'Автономная',
    distUnknown: 'Не определена',
    detectSteam: 'Библиотека Steam',
    detectRegistry: 'Реестр Windows',
    detectStandard: 'Стандартный путь',
    detectManual: 'Выбрано вручную',
    detectSaved: 'Сохранённый путь',
    detectNone: 'Не найдено',
    themeLight: 'Светлая тема',
    themeDark: 'Тёмная тема',
    switchLang: 'Переключить язык интерфейса (RU / EN)',
    gameRunningBadge: 'PCM.exe активен',
    hintDragWindow: 'Удерживайте шапку окна, чтобы переместить его по экрану',
    hintBrandBadge: 'SST Ξ NITOKIN — утилита восстановления российского флага для PCM 26',
    hintLangButton: 'Переключить язык интерфейса между русским и английским',
    hintThemeLight: 'Включить светлую тему оформления',
    hintThemeDark: 'Включить тёмную тему оформления',
    hintMinimize: 'Свернуть или развернуть содержимое окна',
    hintClose: 'Закрыть окно утилиты',
    hintGameVersion: 'Версия из ресурса EXE; * — предположение по имени папки',
    hintBuildId: 'Идентификатор сборки Steam из файла appmanifest (если доступен)',
    hintPatchStatus: 'Текущее состояние патча восстановления флага',
    hintCompatibility: 'Результат проверки PCM.exe, запущенных процессов и целевых ресурсов',
    hintPathInput: 'Полный путь к корневой папке с игрой (нажмите Enter для проверки)',
    hintBrowseButton: 'Открыть проводник и выбрать папку с установленной игрой',
    hintFlagOriginal: 'Исходный белый флаг, отображаемый в игре по умолчанию',
    hintFlagArrow: 'Безопасная замена ресурса флага без изменения базы гонщиков',
    hintFlagRestored: 'Российский триколор после применения патча',
    hintRestoreButton: 'Создать резервную копию, проверить SHA-256 и восстановить российский флаг',
    hintRemoveButton: 'Удалить патч и вернуть исходный файл из резервной копии',
    hintStatusLine: 'Текущее состояние утилиты и последней проверки',
    hintDiagnosticsButton: 'Открыть или скрыть техническую диагностику и хеши SHA-256',
    hintTipsButton: 'Показать или скрыть краткую справку по работе с утилитой',
  },
  en: {
    appTitle: 'PCM 26 · Russian Flag Fix',
    appSubtitle: 'Restore the Russian national flag for Russian riders',
    gameVersion: 'Game Version',
    buildId: 'Build ID',
    compatibility: 'Compatibility',
    patchStatus: 'Patch Status',
    gamePathLabel: 'Game Folder',
    gamePathPlaceholder: 'Select game root folder (PCM.exe)',
    browse: 'Browse',
    rescan: 'Auto-scan',
    rescanTitle: 'Rescan Steam libraries, Windows Registry, and standard install paths',
    flagSectionTitle: 'National Flag',
    flagSubSwap: 'Fix Patch restores the Russian riders’ flag removed by the developers.',
    flagSubApplied: 'Russian tricolor active',
    flagOriginal: 'Original',
    flagRestored: 'After restore',
    restoreFlag: 'Restore Flag',
    removePatch: 'Remove Patch',
    safetyNote: 'Rider nationality, stats, saves, and localization remain untouched.',
    diagnosticsToggle: 'Diagnostics',
    tipsToggle: 'Tips',
    tipPath: 'Select the Pro Cycling Manager 26 root folder containing PCM.exe.',
    tipCompat: 'Close the game before patching and confirm compatibility and SHA-256 checks.',
    tipSafety: 'Only the flag texture resource is touched; saves, careers, and localization stay intact.',
    tipRollback: 'Write errors trigger automatic rollback; use Remove Patch to restore the original file.',
    authorLabel: 'Developer:',
    authorName: 'Tin Niko',
    authorWebsiteTitle: 'Tin Niko Official Website',
    authorTelegramTitle: 'Tin Niko Telegram',
    authorGithubTitle: 'Tin Niko GitHub',
    statusReady: 'Ready',
    statusScanning: 'Scanning system…',
    statusSpecifyFolder: 'Select the game root folder',
    statusPatched: 'Patch installed and SHA-256 verified',
    statusGameRunning: 'Close Pro Cycling Manager 26 before modifying files',
    statusIncompatible: 'Installation blocked',
    compatNeedsFolder: 'Awaiting folder',
    compatCompatible: 'Ready to check',
    compatGameRunning: 'Game running',
    compatIncompatible: 'Incompatible',
    patchNeedsFolder: 'Not checked',
    patchNotInstalled: 'Not installed',
    patchInstalled: 'Installed',
    patchIncompatible: 'Unavailable',
    reasonMissingExe: 'The PCM 26 executable was not found in the selected folder.',
    reasonInvalidPe: 'PCM.exe is corrupted or not a valid Windows PE binary.',
    reasonGameRunning: 'Running PCM.exe process detected.',
    reasonMissingPatchResource:
      'Target flag resource (Gui/flags/rus.png or patch payload) was not found in the game folder. Original patch source files were not bundled.',
    reasonHashMismatch: 'SHA-256 checksum does not match expected state.',
    reasonCorruptBackup: 'Patch verification record is missing or damaged.',
    toastInstallSuccess: 'Russian flag restored. SHA-256 verified.',
    toastUninstallSuccess: 'Patch removed. Original game files untouched.',
    toastErrorPrefix: 'Error:',
    diagEnvironment: 'Runtime',
    diagDistribution: 'Edition',
    diagDetection: 'Source',
    diagTargetFile: 'Target file',
    diagOriginalSha: 'Original SHA-256',
    diagCurrentSha: 'Current SHA-256',
    diagBackupSha: 'Backup SHA-256',
    diagLogTitle: 'Diagnostic Log',
    minimize: 'Minimize',
    restoreWindow: 'Restore window',
    closeWindow: 'Close',
    windowClosedTitle: 'SST Ξ NITOKIN — PCM 26 Russian Flag Fix',
    windowClosedHint: 'Utility window closed.',
    reopenWindow: 'Reopen',
    distSteam: 'Steam',
    distStandalone: 'Standalone',
    distUnknown: 'Unknown',
    detectSteam: 'Steam Library',
    detectRegistry: 'Windows Registry',
    detectStandard: 'Standard Path',
    detectManual: 'Manual Selection',
    detectSaved: 'Saved Path',
    detectNone: 'Not detected',
    themeLight: 'Light theme',
    themeDark: 'Dark theme',
    switchLang: 'Switch interface language (RU / EN)',
    gameRunningBadge: 'PCM.exe running',
    hintDragWindow: 'Drag the title bar to reposition the window',
    hintBrandBadge: 'SST Ξ NITOKIN — PCM 26 Russian Flag restoration utility',
    hintLangButton: 'Switch interface language between Russian and English',
    hintThemeLight: 'Switch to light theme',
    hintThemeDark: 'Switch to dark theme',
    hintMinimize: 'Minimize or restore the utility window',
    hintClose: 'Close the utility window',
    hintGameVersion: 'Version from EXE resource; * — inferred from folder name',
    hintBuildId: 'Steam Build ID parsed from appmanifest (if available)',
    hintPatchStatus: 'Current installation state of the flag patch',
    hintCompatibility: 'Compatibility check across PCM.exe, running processes, and flag resources',
    hintPathInput: 'Path to the Pro Cycling Manager 26 root folder (press Enter to inspect)',
    hintBrowseButton: 'Browse and select the game installation folder',
    hintFlagOriginal: 'Default neutral white flag shown in-game',
    hintFlagArrow: 'Safe flag resource replacement without altering rider stats or nationalities',
    hintFlagRestored: 'Restored Russian tricolor flag after applying the patch',
    hintRestoreButton: 'Create a separate verified PAK and check SHA-256',
    hintRemoveButton: 'Remove only the verified PAK',
    hintStatusLine: 'Current operational status and latest check result',
    hintDiagnosticsButton: 'Expand or collapse technical diagnostics and SHA-256 hashes',
    hintTipsButton: 'Show or hide quick usage tips for the utility',
  },
};
