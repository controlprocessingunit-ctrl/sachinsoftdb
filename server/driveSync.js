import fs from 'node:fs';
import path from 'node:path';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

export class DriveSyncManager {
  constructor({ folderName = 'SachinSoftDB', storeFileName = 'sachinsoftdb_store.json' } = {}) {
    this.folderName = folderName;
    this.storeFileName = storeFileName;
    this.enabled = false;
    this.lastSyncAt = null;
    this.lastError = '';
    this.creds = null;
    this.accessToken = null;
    this.tokenExpiryMs = 0;
    this.folderId = null;
    this.uploadsFolderId = null;
    this.storeFileId = null;
    this._syncQueue = Promise.resolve();

    const rawEnv = process.env.GOOGLE_OAUTH_TOKEN_JSON || process.env.GOOGLE_OAUTH_JSON;
    if (rawEnv) {
      try {
        this.creds = JSON.parse(rawEnv);
        if (this.creds?.refresh_token && this.creds?.client_id && this.creds?.client_secret) {
          this.enabled = true;
          this.accessToken = this.creds.token || null;
        }
      } catch (err) {
        this.lastError = `Invalid GOOGLE_OAUTH_TOKEN_JSON: ${err.message}`;
      }
    }
  }

  async getAccessToken() {
    if (!this.enabled || !this.creds) return null;
    if (this.accessToken && Date.now() < this.tokenExpiryMs - 60000) {
      return this.accessToken;
    }

    const tokenUri = this.creds.token_uri || 'https://oauth2.googleapis.com/token';
    const body = new URLSearchParams({
      client_id: this.creds.client_id,
      client_secret: this.creds.client_secret,
      refresh_token: this.creds.refresh_token,
      grant_type: 'refresh_token'
    });

    const res = await fetch(tokenUri, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`OAuth token refresh failed (${res.status}): ${txt}`);
    }
    const json = await res.json();
    this.accessToken = json.access_token;
    this.tokenExpiryMs = Date.now() + (Number(json.expires_in) || 3500) * 1000;
    return this.accessToken;
  }

  async driveFetch(url, options = {}) {
    const token = await this.getAccessToken();
    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${token}`);
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Drive API error (${res.status}): ${txt}`);
    }
    return res;
  }

  async findOrCreateFolder(name, parentId = null) {
    const parentFilter = parentId ? ` and '${parentId}' in parents` : '';
    const q = encodeURIComponent(
      `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false${parentFilter}`
    );
    const res = await this.driveFetch(`${DRIVE_API}/files?q=${q}&spaces=drive&fields=files(id,name)`);
    const data = await res.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }

    const createRes = await this.driveFetch(`${DRIVE_API}/files?fields=id`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.folder',
        ...(parentId ? { parents: [parentId] } : {})
      })
    });
    const created = await createRes.json();
    return created.id;
  }

  async ensureFolders() {
    if (!this.folderId) {
      this.folderId = await this.findOrCreateFolder(this.folderName);
    }
    if (!this.uploadsFolderId) {
      this.uploadsFolderId = await this.findOrCreateFolder('uploads', this.folderId);
    }
  }

  async findFile(name, parentId) {
    const q = encodeURIComponent(`name='${name}' and '${parentId}' in parents and trashed=false`);
    const res = await this.driveFetch(`${DRIVE_API}/files?q=${q}&spaces=drive&fields=files(id,name,size)`);
    const data = await res.json();
    return data.files?.[0] || null;
  }

  async uploadFileBytes({ name, parentId, existingFileId = null, contentType = 'application/octet-stream', buffer }) {
    const boundary = `----SoftDiaryBoundary${Date.now()}`;
    const metadata = existingFileId ? {} : { name, parents: [parentId] };

    const part1 = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
        `--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`
    );
    const part3 = Buffer.from(`\r\n--${boundary}--`);
    const multipartBody = Buffer.concat([part1, buffer, part3]);

    const url = existingFileId
      ? `${UPLOAD_API}/files/${existingFileId}?uploadType=multipart&fields=id`
      : `${UPLOAD_API}/files?uploadType=multipart&fields=id`;
    const method = existingFileId ? 'PATCH' : 'POST';

    const res = await this.driveFetch(url, {
      method,
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body: multipartBody
    });
    const data = await res.json();
    return data.id;
  }

  async downloadFileBytes(fileId) {
    const res = await this.driveFetch(`${DRIVE_API}/files/${fileId}?alt=media&acknowledgeAbuse=true`);
    const arr = await res.arrayBuffer();
    return Buffer.from(arr);
  }

  async initializeAndRestore(storeManager) {
    if (!this.enabled) return false;
    try {
      await this.ensureFolders();
      const remoteStore = await this.findFile(this.storeFileName, this.folderId);
      if (remoteStore) {
        this.storeFileId = remoteStore.id;
        const buf = await this.downloadFileBytes(remoteStore.id);
        const parsed = JSON.parse(buf.toString('utf8'));
        if (parsed && Array.isArray(parsed.software)) {
          storeManager.applyExternalState(parsed);
          // Restore any missing uploaded binaries from Drive uploads folder
          for (const item of parsed.software) {
            if (item.storageType === 'upload' && item.storageRef) {
              const safeName = path.basename(item.storageRef);
              const localPath = path.resolve(storeManager.uploadsDir, safeName);
              if (!fs.existsSync(localPath)) {
                const remoteBin = await this.findFile(safeName, this.uploadsFolderId);
                if (remoteBin) {
                  const binBuf = await this.downloadFileBytes(remoteBin.id);
                  fs.writeFileSync(localPath, binBuf);
                }
              }
            }
          }
          this.lastSyncAt = Date.now();
          this.lastError = '';
          console.log('[INFO] Restored store from Google Drive.');
          return true;
        }
      } else {
        await this.pushStoreNow(storeManager.state);
      }
      return false;
    } catch (err) {
      this.lastError = err.message;
      console.error('[ERROR] Drive init restore failed:', err.message);
      return false;
    }
  }

  async pushStoreNow(stateObj) {
    if (!this.enabled) return;
    await this.ensureFolders();
    const buf = Buffer.from(JSON.stringify(stateObj, null, 2), 'utf8');
    this.storeFileId = await this.uploadFileBytes({
      name: this.storeFileName,
      parentId: this.folderId,
      existingFileId: this.storeFileId,
      contentType: 'application/json',
      buffer: buf
    });
    this.lastSyncAt = Date.now();
    this.lastError = '';
  }

  queueStoreSync(stateObj) {
    if (!this.enabled) return;
    const snapshot = JSON.parse(JSON.stringify(stateObj));
    this._syncQueue = this._syncQueue
      .then(() => this.pushStoreNow(snapshot))
      .catch((err) => {
        this.lastError = err.message;
        console.error('[ERROR] Drive store sync failed:', err.message);
      });
  }

  queueUploadBinary(filePath, fileName) {
    if (!this.enabled || !fs.existsSync(filePath)) return;
    this._syncQueue = this._syncQueue
      .then(async () => {
        await this.ensureFolders();
        const existing = await this.findFile(fileName, this.uploadsFolderId);
        const buf = fs.readFileSync(filePath);
        await this.uploadFileBytes({
          name: fileName,
          parentId: this.uploadsFolderId,
          existingFileId: existing?.id || null,
          contentType: 'application/octet-stream',
          buffer: buf
        });
        this.lastSyncAt = Date.now();
        this.lastError = '';
      })
      .catch((err) => {
        this.lastError = err.message;
        console.error('[ERROR] Drive binary upload failed:', err.message);
      });
  }
}
