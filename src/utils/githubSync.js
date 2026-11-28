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

/**
 * Sync local data with GitHub repository
 */
export async function syncWithGitHub() {
  const settings = getSettings();
  const { githubToken, githubRepo, githubBranch = 'main' } = settings;

  if (!githubToken || !githubRepo) {
    return {
      success: false,
      message: 'توکن گیت‌هاب یا نام مخزن (ریپازیتوری) تنظیم نشده است.'
    };
  }

  const cleanRepo = githubRepo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
  const url = `https://api.github.com/repos/${cleanRepo}/contents/${FILE_PATH}?ref=${githubBranch}`;
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'Authorization': `Bearer ${githubToken.trim()}`,
    'X-GitHub-Api-Version': '2022-11-28'
  };

  try {
    // 1. Fetch remote file
    let remoteFileSha = null;
    let remoteProjects = [];
    let remoteEntries = [];

    const getRes = await fetch(url, { headers });

    if (getRes.status === 200) {
      const data = await getRes.json();
      remoteFileSha = data.sha;
      // Decode UTF-8 base64
      const binaryString = atob(data.content.replace(/\s/g, ''));
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const decodedJson = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(decodedJson);
      remoteProjects = parsed.projects || [];
      remoteEntries = parsed.entries || [];
    } else if (getRes.status === 404) {
      // File doesn't exist yet, we will create it in step 3
      remoteFileSha = null;
    } else if (getRes.status === 401 || getRes.status === 403) {
      return {
        success: false,
        message: 'خطای دسترسی گیت‌هاب: توکن معتبر نیست یا دسترسی به مخزن داده نشده است.'
      };
    } else {
      return {
        success: false,
        message: `خطای سرور گیت‌هاب (${getRes.status}): ${getRes.statusText}`
      };
    }

    // 2. Merge local and remote
    const localProjects = getAllProjectsWithDeleted();
    const localEntries = getAllEntriesWithDeleted();

    const mergedProjects = mergeItems(localProjects, remoteProjects);
    const mergedEntries = mergeItems(localEntries, remoteEntries);

    // Save locally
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
    // Encode UTF-8 to base64 safely
    const utf8Bytes = new TextEncoder().encode(jsonString);
    let binary = '';
    for (let i = 0; i < utf8Bytes.length; i++) {
      binary += String.fromCharCode(utf8Bytes[i]);
    }
    const base64Content = btoa(binary);

    const putBody = {
      message: `🔄 بروزرسانی خودکار زمانگیر [${new Date().toLocaleDateString('fa-IR')}]`,
      content: base64Content,
      branch: githubBranch
    };

    if (remoteFileSha) {
      putBody.sha = remoteFileSha;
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
    } else {
      const errData = await putRes.json().catch(() => ({}));
      return {
        success: false,
        message: `خطا در ارسال اطلاعات به گیت‌هاب: ${errData.message || putRes.statusText}`
      };
    }
  } catch (err) {
    console.error('Sync error:', err);
    return {
      success: false,
      message: `خطای ارتباطی: ${err.message || 'لطفاً اتصال اینترنت را بررسی کنید.'}`
    };
  }
}
