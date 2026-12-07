import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await getMongoDb();
    const events = await db
      .collection('auditoria_eventos')
      .find({})
      .sort({ timestamp: -1 })
      .limit(40)
      .toArray();

    return NextResponse.json({
      data: events.map((e) => ({ ...e, _id: e._id.toString() })),
      source: 'MongoDB Atlas (auditoria_eventos)',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al leer auditoría' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const db = await getMongoDb();
    const result = await db.collection('auditoria_eventos').deleteMany({});
    return NextResponse.json({ deletedCount: result.deletedCount });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al limpiar auditoría' },
      { status: 500 }
    );
  }
}
