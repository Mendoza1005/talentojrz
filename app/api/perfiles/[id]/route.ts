import { ObjectId } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getMongoDb } from '@/lib/mongodb';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await getMongoDb();
    const col = db.collection('perfiles_extendidos');

    const query = ObjectId.isValid(id)
      ? { _id: new ObjectId(id) }
      : { candidato_id_sql: Number(id) };

    const res = await col.deleteOne(query);
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Perfil extendido no encontrado' }, { status: 404 });
    }

    await logHybridEvent('MongoDB', 'ELIMINAR_PERFIL_EXTENDIDO', { id });
    return NextResponse.json({ deleted: true, id, source: 'MongoDB Atlas (NoSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar perfil extendido' },
      { status: 500 }
    );
  }
}
