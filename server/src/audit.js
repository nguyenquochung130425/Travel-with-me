import { getDbPool, sql } from './db.js';

const memoryAuditLogs = [];
const MAX_MEMORY_AUDIT_LOGS = 200;

/**
 * Ghi nhận sự kiện kiểm toán bảo mật & thao tác quản trị vào dbo.audit_logs.
 * Không làm gián đoạn luồng request chính nếu SQL Server tạm thời bận.
 */
export async function writeAuditLog({
  actorUserId = null,
  actorEmail = null,
  actorRole = null,
  actionType,
  targetRef = null,
  statusCode = 200,
  detailMessage = ''
}) {
  const entry = {
    logId: Date.now() + Math.floor(Math.random() * 1000),
    actorUserId: actorUserId ? Number(actorUserId) || null : null,
    actorEmail: actorEmail || 'anonymous',
    actorRole: actorRole || 'GUEST',
    actionType: String(actionType || 'SYSTEM_EVENT').slice(0, 60),
    targetRef: targetRef ? String(targetRef).slice(0, 120) : null,
    statusCode: Number(statusCode) || 200,
    detailMessage: String(detailMessage || '').slice(0, 500),
    createdAt: new Date().toISOString()
  };

  memoryAuditLogs.unshift(entry);
  if (memoryAuditLogs.length > MAX_MEMORY_AUDIT_LOGS) {
    memoryAuditLogs.length = MAX_MEMORY_AUDIT_LOGS;
  }

  try {
    const pool = await getDbPool();
    if (pool) {
      await pool.request()
        .input('actorUserId', sql.BigInt, entry.actorUserId)
        .input('actorEmail', sql.NVarChar(150), entry.actorEmail)
        .input('actorRole', sql.VarChar(40), entry.actorRole)
        .input('actionType', sql.VarChar(60), entry.actionType)
        .input('targetRef', sql.VarChar(120), entry.targetRef)
        .input('statusCode', sql.Int, entry.statusCode)
        .input('detailMessage', sql.NVarChar(500), entry.detailMessage)
        .query(`
          INSERT INTO dbo.audit_logs (
            actor_user_id, actor_email, actor_role, action_type, target_ref, status_code, detail_message, created_at
          )
          VALUES (
            @actorUserId, @actorEmail, @actorRole, @actionType, @targetRef, @statusCode, @detailMessage, GETDATE()
          );
        `);
    }
  } catch (err) {
    console.warn('[AuditLog] Không thể ghi dbo.audit_logs:', err.message);
  }
}

/**
 * Đọc danh sách nhật ký kiểm toán bảo mật từ SQL Server (kèm fallback bộ nhớ đệm).
 */
export async function readAuditLogs({ actionType = 'ALL', q = '', limit = 100 } = {}) {
  const safeLimit = Math.min(250, Math.max(10, Number(limit) || 100));
  try {
    const pool = await getDbPool();
    if (pool) {
      const request = pool.request().input('limit', sql.Int, safeLimit);
      const clauses = [];

      if (actionType && actionType !== 'ALL') {
        request.input('actionType', sql.VarChar(60), String(actionType));
        clauses.push('action_type = @actionType');
      }
      if (q && String(q).trim()) {
        request.input('kw', sql.NVarChar(200), `%${String(q).trim()}%`);
        clauses.push('(actor_email LIKE @kw OR action_type LIKE @kw OR target_ref LIKE @kw OR detail_message LIKE @kw)');
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const result = await request.query(`
        SELECT TOP (@limit)
          log_id AS logId,
          actor_user_id AS actorUserId,
          actor_email AS actorEmail,
          actor_role AS actorRole,
          action_type AS actionType,
          target_ref AS targetRef,
          status_code AS statusCode,
          detail_message AS detailMessage,
          created_at AS createdAt
        FROM dbo.audit_logs
        ${whereSql}
        ORDER BY created_at DESC, log_id DESC;
      `);

      return result.recordset;
    }
  } catch (err) {
    console.warn('[AuditLog] Lỗi đọc dbo.audit_logs:', err.message);
  }

  return memoryAuditLogs.filter((item) => {
    if (actionType && actionType !== 'ALL' && item.actionType !== actionType) return false;
    if (q && String(q).trim()) {
      const kw = String(q).toLowerCase().trim();
      return (
        item.actorEmail?.toLowerCase().includes(kw) ||
        item.actionType?.toLowerCase().includes(kw) ||
        item.targetRef?.toLowerCase().includes(kw) ||
        item.detailMessage?.toLowerCase().includes(kw)
      );
    }
    return true;
  }).slice(0, safeLimit);
}
