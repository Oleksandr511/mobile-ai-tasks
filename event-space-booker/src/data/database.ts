import { SQLiteDatabase } from "expo-sqlite";
import {
  Coordination,
  Participant,
  AvailabilityWindow,
  Constraint,
} from "../domain/models";

export async function initializeDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA foreign_keys = ON;
    
    CREATE TABLE IF NOT EXISTS coordinations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      durationMinutes INTEGER NOT NULL,
      timezone TEXT NOT NULL,
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS participants (
      id TEXT PRIMARY KEY,
      coordinationId TEXT NOT NULL,
      name TEXT NOT NULL,
      timezone TEXT NOT NULL,
      isHost INTEGER NOT NULL,
      FOREIGN KEY (coordinationId) REFERENCES coordinations (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS availability (
      id TEXT PRIMARY KEY,
      participantId TEXT NOT NULL,
      startUtc TEXT NOT NULL,
      endUtc TEXT NOT NULL,
      FOREIGN KEY (participantId) REFERENCES participants (id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS constraints (
      id TEXT PRIMARY KEY,
      coordinationId TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      valuesJson TEXT NOT NULL,
      FOREIGN KEY (coordinationId) REFERENCES coordinations (id) ON DELETE CASCADE
    );
  `);
}

export class CoordinationRepository {
  constructor(private db: SQLiteDatabase) {}

  async save(coordination: Coordination): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO coordinations (id, title, durationMinutes, timezone, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        coordination.id,
        coordination.title,
        coordination.durationMinutes,
        coordination.timezone,
        coordination.status,
        coordination.createdAt,
        coordination.updatedAt,
      ]
    );
  }

  async getById(id: string): Promise<Coordination | null> {
    return await this.db.getFirstAsync<Coordination>(
      `SELECT * FROM coordinations WHERE id = ?`,
      [id]
    );
  }
}

export class ParticipantRepository {
  constructor(private db: SQLiteDatabase) {}

  async save(participant: Participant): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO participants (id, coordinationId, name, timezone, isHost)
       VALUES (?, ?, ?, ?, ?)`,
      [
        participant.id,
        participant.coordinationId,
        participant.name,
        participant.timezone,
        participant.isHost ? 1 : 0,
      ]
    );
  }

  async getByCoordinationId(coordinationId: string): Promise<Participant[]> {
    const results = await this.db.getAllAsync<any>(
      `SELECT * FROM participants WHERE coordinationId = ?`,
      [coordinationId]
    );
    return results.map(r => ({ ...r, isHost: !!r.isHost }));
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync(`DELETE FROM participants WHERE id = ?`, [id]);
  }
}

export class AvailabilityRepository {
  constructor(private db: SQLiteDatabase) {}

  async save(window: AvailabilityWindow): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO availability (id, participantId, startUtc, endUtc)
       VALUES (?, ?, ?, ?)`,
      [window.id, window.participantId, window.startUtc, window.endUtc]
    );
  }

  async getByCoordinationId(coordinationId: string): Promise<AvailabilityWindow[]> {
    return await this.db.getAllAsync<AvailabilityWindow>(
      `SELECT a.* FROM availability a
       JOIN participants p ON a.participantId = p.id
       WHERE p.coordinationId = ?`,
      [coordinationId]
    );
  }

  async deleteById(id: string): Promise<void> {
    await this.db.runAsync(`DELETE FROM availability WHERE id = ?`, [id]);
  }
}

export class ConstraintRepository {
  constructor(private db: SQLiteDatabase) {}

  async save(constraint: Constraint): Promise<void> {
    await this.db.runAsync(
      `INSERT OR REPLACE INTO constraints (id, coordinationId, type, description, valuesJson)
       VALUES (?, ?, ?, ?, ?)`,
      [
        constraint.id,
        constraint.coordinationId,
        constraint.type,
        constraint.description,
        JSON.stringify(constraint.values),
      ]
    );
  }

  async getByCoordinationId(coordinationId: string): Promise<Constraint[]> {
    const results = await this.db.getAllAsync<any>(
      `SELECT * FROM constraints WHERE coordinationId = ?`,
      [coordinationId]
    );
    return results.map(r => ({
      ...r,
      values: JSON.parse(r.valuesJson),
    }));
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync(`DELETE FROM constraints WHERE id = ?`, [id]);
  }
}
