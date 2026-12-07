import { getMongoConfig, getMongoDb } from './mongodb';

export async function logHybridEvent(
  origen_bd: 'Supabase' | 'MongoDB' | 'Híbrido',
  accion: string,
  detalle: Record<string, unknown>
) {
  try {
    const { configured } = getMongoConfig();
    if (!configured) return;

    const db = await getMongoDb();
    await db.collection('auditoria_eventos').insertOne({
      origen_bd,
      accion,
      detalle,
      timestamp: new Date(),
    });
  } catch {
    // La auditoría no debe interrumpir el flujo principal si ocurre un fallo transitorio
  }
}
