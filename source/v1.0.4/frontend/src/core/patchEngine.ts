export type IndicatorTone = 'green' | 'yellow' | 'red';

export type CompatibilityState =
  | 'needs_folder'
  | 'compatible'
  | 'game_running'
  | 'incompatible';

export type PatchState =
  | 'needs_folder'
  | 'not_installed'
  | 'installed'
  | 'incompatible';

export type DetectionSource =
  | 'none'
  | 'steam_library'
  | 'windows_registry'
  | 'standard_path'
  | 'manual_browse'
  | 'saved_path';

export interface PatchBackupManifest {
  formatVersion: 1;
  appName: 'SST_NITOKIN_PCM26_FLAG_FIX';
  installedAt: string;
  gameVersion: string | null;
  buildId: string | null;
  targetRelativePath: string;
  backupRelativePath: string;
  originalSha256: string;
  patchedSha256: string;
}

export interface GameInspectionResult {
  found: boolean;
  environment: 'windows' | 'linux' | 'darwin' | 'browser';
  gamePath: string;
  distribution: 'steam' | 'standalone' | 'unknown';
  detectionSource: DetectionSource;
  exeVerified: boolean;
  gameVersion: string | null;
  buildId: string | null;
  gameRunning: boolean;
  compatibility: CompatibilityState;
  compatibilityTone: IndicatorTone;
  compatibilityReasonCode:
    | 'ok'
    | 'no_folder'
    | 'missing_exe'
    | 'invalid_pe'
    | 'game_running'
    | 'missing_patch_resource'
    | 'hash_mismatch'
    | 'corrupt_backup';
  compatibilityReasonDetail?: string;
  patchState: PatchState;
  patchTone: IndicatorTone;
  targetRelativePath: string | null;
  originalSha256: string | null;
  currentSha256: string | null;
  backupSha256: string | null;
  canInstall: boolean;
  canUninstall: boolean;
  diagnostics: string[];
}

