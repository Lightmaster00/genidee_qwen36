import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
let dbInstance: any = null;

function getDb(): any {
  if (!dbInstance) {
    const DB_DIR = path.join(process.cwd(), 'data');
    const DB_PATH = path.join(DB_DIR, 'genidee.db');

    // Ensure data directory exists
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }

    const Database = require('better-sqlite3');
    dbInstance = Database(DB_PATH);
    dbInstance.pragma('journal_mode = WAL');
    dbInstance.pragma('foreign_keys = ON');

    // Create tables
    dbInstance.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        is_premium INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'application',
        title TEXT NOT NULL,
        initial_idea TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        maturity_score INTEGER DEFAULT 0,
        shared_link_token TEXT,
        client_branding TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS project_sections (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        parent_id TEXT,
        key TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'to_arbitrate',
        order_index INTEGER DEFAULT 0,
        metadata TEXT DEFAULT '{}',
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_id) REFERENCES project_sections(id)
      );

      CREATE TABLE IF NOT EXISTS share_comments (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        section_id TEXT,
        author_name TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
      CREATE INDEX IF NOT EXISTS idx_sections_project ON project_sections(project_id);
      CREATE INDEX IF NOT EXISTS idx_comments_project ON share_comments(project_id);
      CREATE INDEX IF NOT EXISTS idx_projects_token ON projects(shared_link_token);
    `);
  }
  return dbInstance;
}

// ─── Database Functions ───

const createUser = (id: string, email: string, name: string, passwordHash: string) => {
  const db = getDb();
  return db.prepare('INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)').run(id, email, name, passwordHash);
};

const getUserByEmail = (email: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as any;
};

const getUserById = (id: string) => {
  const db = getDb();
  return db.prepare('SELECT id, email, name, is_premium, created_at FROM users WHERE id = ?').get(id) as any;
};

const createProject = (id: string, userId: string, type: string, title: string, initialIdea: string) => {
  const db = getDb();
  return db.prepare('INSERT INTO projects (id, user_id, type, title, initial_idea, status) VALUES (?, ?, ?, ?, ?, \'draft\')').run(id, userId, type, title, initialIdea);
};

const getProjectById = (id: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM projects WHERE id = ?').get(id) as any;
};

const getProjectByToken = (token: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM projects WHERE shared_link_token = ?').get(token) as any;
};

const getProjectsByUser = (userId: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC').all() as any[];
};

const updateProject = (title: string, type: string, initialIdea: string, status: string, maturityScore: number, sharedLinkToken: string | null, clientBranding: string | null, id: string) => {
  const db = getDb();
  return db.prepare('UPDATE projects SET title = ?, type = ?, initial_idea = ?, status = ?, maturity_score = ?, shared_link_token = ?, client_branding = ?, updated_at = datetime(\'now\') WHERE id = ?').run(title, type, initialIdea, status, maturityScore, sharedLinkToken, clientBranding, id);
};

const updateProjectStatus = (status: string, maturityScore: number, projectId: string) => {
  const db = getDb();
  return db.prepare('UPDATE projects SET status = ?, maturity_score = ?, updated_at = datetime(\'now\') WHERE id = ?').run(status, maturityScore, projectId);
};

const deleteProject = (id: string) => {
  const db = getDb();
  return db.prepare('DELETE FROM projects WHERE id = ?').run(id);
};

const createSection = (id: string, projectId: string, parentId: string | null, key: string, title: string, content: string, status: string, orderIndex: number, metadata: string) => {
  const db = getDb();
  return db.prepare('INSERT INTO project_sections (id, project_id, parent_id, key, title, content, status, order_index, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, projectId, parentId, key, title, content, status, orderIndex, metadata);
};

const getSectionsByProject = (projectId: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM project_sections WHERE project_id = ? ORDER BY order_index, key').all() as any[];
};

const getSectionById = (id: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM project_sections WHERE id = ?').get(id) as any;
};

const updateSection = (content: string, status: string, metadata: string, id: string) => {
  const db = getDb();
  return db.prepare('UPDATE project_sections SET content = ?, status = ?, metadata = ?, updated_at = datetime(\'now\') WHERE id = ?').run(content, status, metadata, id);
};

const deleteSection = (id: string) => {
  const db = getDb();
  return db.prepare('DELETE FROM project_sections WHERE id = ?').run(id);
};

const createComment = (id: string, projectId: string, sectionId: string | null, authorName: string, content: string) => {
  const db = getDb();
  return db.prepare('INSERT INTO share_comments (id, project_id, section_id, author_name, content) VALUES (?, ?, ?, ?, ?)').run(id, projectId, sectionId, authorName, content);
};

const getCommentsByProject = (projectId: string) => {
  const db = getDb();
  return db.prepare('SELECT * FROM share_comments WHERE project_id = ? ORDER BY created_at DESC').all() as any[];
};

// ─── Exported API ───
export {
  getDb,
  createUser,
  getUserByEmail,
  getUserById,
  createProject,
  getProjectById,
  getProjectByToken,
  getProjectsByUser,
  updateProject,
  updateProjectStatus,
  deleteProject,
  createSection,
  getSectionsByProject,
  getSectionById,
  updateSection,
  deleteSection,
  createComment,
  getCommentsByProject,
  uuidv4 as uuid,
};

export function hashPasswordFn(pw: string): string {
  return bcrypt.hashSync(pw, 10);
}

export function verifyPasswordFn(pw: string, hash: string): boolean {
  return bcrypt.compareSync(pw, hash);
}
