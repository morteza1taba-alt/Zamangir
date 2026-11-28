import {
  getAllProjectsWithDeleted,
  getAllEntriesWithDeleted,
  saveProjects,
  saveEntries,
  getSettings,
  saveSettings,
  mergeItems
} from './storage';

const FILE_PATH = 'zamangir_data.json';
let isSyncInProgress = false;

/**
 * Fetch remote file with cache-busting to always get latest SHA
 */
async function fetchRemoteFile(cleanRepo, branch, headers) {
  // Use unique timestamp param and no-store to prevent browser/CDN caching
  const url = `https://api.github.com/repos/${cleanRepo}/contents/${FILE_PATH}?ref=${branch}&_t=${Date.now()}`;
  
  const getRes = await fetch(url, {
    method: 'GET',
    headers: {
      ...headers,
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache'
    },
    cache: 'no-store'
  });

  if (getRes.status === 200) {
    const data = await getRes.json();
    const sha = data.sha;
    
    // Decode UTF-8 base64 safely
    const binaryString = atob(data.content.replace(/\s/g, ''));
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const decodedJson = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(decodedJson);

    return {
      exists: true,
      sha,
      projects: parsed.projects || [],
      entries: parsed.entries || []
    };
  } else if (getRes.status === 404) {
    return {
      exists: false,
      sha: null,
      projects: [],
      entries: []
    };
  } else if (getRes.status === 401 || getRes.status === 403) {
    throw new Error('خطای دسترسی گیت‌هاب: توکن معتبر نیست یا دسترسی repo ندارد.');
  } else {
    throw new Error(`خطای دریافت از گیت‌هاب (${getRes.status}): ${getRes.statusText}`);
  }
}

/**
 * Sync local data with GitHub repository with auto-retry on SHA conflict
 */
export async function syncWithGitHub() {
  if (isSyncInProgress) {
    return {
      success: false,
      message: 'یک عملیات همگام‌سازی در حال انجام است. لطفاً چند لحظه صبر کنید.'
    };
  }

  isSyncInProgress = true;

  try {
    const settings = getSettings();
    const { githubToken, githubRepo, githubBranch = 'main' } = settings;

    if (!githubToken || !githubRepo) {
      return {
        success: false,
        message: 'توکن گیت‌هاب یا نام مخزن (ریپازیتوری) تنظیم نشده است.'
      };
    }

    const cleanRepo = githubRepo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'Authorization': `Bearer ${githubToken.trim()}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };

    // Retry loop (up to 3 attempts in case of concurrent changes / SHA mismatch)
    let lastError = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        // 1. Fetch latest remote state
        const remote = await fetchRemoteFile(cleanRepo, githubBranch, headers);

        // 2. Merge local and remote
        const localProjects = getAllProjectsWithDeleted();
        const localEntries = getAllEntriesWithDeleted();

        const mergedProjects = mergeItems(localProjects, remote.projects);
        const mergedEntries = mergeItems(localEntries, remote.entries);

        // Save merged state locally
        saveProjects(mergedProjects);
        saveEntries(mergedEntries);

        // 3. Prepare payload to commit back to GitHub
        const dataToSave = {
          version: 1,
          lastSyncedAt: new Date().toISOString(),
          projects: mergedProjects,
          entries: mergedEntries
        };

        const jsonString = JSON.stringify(dataToSave, null, 2);
        const utf8Bytes = new TextEncoder().encode(jsonString);
        let binary = '';
        for (let i = 0; i < utf8Bytes.length; i++) {
          binary += String.fromCharCode(utf8Bytes[i]);
        }
        const base64Content = btoa(binary);

        const putBody = {
          message: `🔄 همگام‌سازی زمانگیر [${new Date().toLocaleDateString('fa-IR')}]`,
          content: base64Content,
          branch: githubBranch
        };

        if (remote.sha) {
          putBody.sha = remote.sha;
        }

        const putUrl = `https://api.github.com/repos/${cleanRepo}/contents/${FILE_PATH}`;
        const putRes = await fetch(putUrl, {
          method: 'PUT',
          headers: {
            ...headers,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(putBody)
        });

        if (putRes.ok) {
          const now = new Date().toISOString();
          saveSettings({
            ...settings,
            lastSync: now
          });

          const activeProjectsCount = mergedProjects.filter(p => !p.isDeleted).length;
          const activeEntriesCount = mergedEntries.filter(e => !e.isDeleted).length;

          return {
            success: true,
            message: `همگام‌سازی با موفقیت انجام شد (${activeProjectsCount} پروژه، ${activeEntriesCount} رکورد ثبت‌شده).`,
            lastSync: now
          };
        }

        // If 409 Conflict (SHA changed in background), retry with fresh fetch
        if (putRes.status === 409 && attempt < 3) {
          console.warn(`SHA conflict on attempt ${attempt}, retrying with fresh fetch...`);
          await new Promise(r => setTimeout(r, 400));
          continue;
        }

        const errData = await putRes.json().catch(() => ({}));
        return {
          success: false,
          message: `خطا در ارسال اطلاعات به گیت‌هاب: ${errData.message || putRes.statusText}`
        };

      } catch (err) {
        lastError = err;
        if (attempt < 3 && err.message?.includes('fetch')) {
          await new Promise(r => setTimeout(r, 500));
          continue;
        }
        break;
      }
    }

    return {
      success: false,
      message: lastError ? lastError.message : 'خطای نامشخص در همگام‌سازی.'
    };

  } finally {
    isSyncInProgress = false;
  }
}
