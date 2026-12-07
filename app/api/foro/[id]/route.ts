import { ObjectId } from 'mongodb';
import { NextRequest, NextResponse } from 'next/server';
import { logHybridEvent } from '@/lib/audit';
import { getMongoDb } from '@/lib/mongodb';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'ObjectId inválido' }, { status: 400 });
    }

    const body = await req.json();
    const parsedTags = Array.isArray(body.etiquetas)
      ? body.etiquetas.map((t: string) => t.trim()).filter(Boolean)
      : typeof body.etiquetas === 'string'
        ? body.etiquetas
            .split(',')
            .map((t: string) => t.trim())
            .filter(Boolean)
        : undefined;

    const updateFields: Record<string, unknown> = {
      updated_at: new Date(),
    };
    if (body.titulo !== undefined) updateFields.titulo = body.titulo.trim();
    if (body.contenido !== undefined) updateFields.contenido = body.contenido.trim();
    if (body.categoria !== undefined) updateFields.categoria = body.categoria;
    if (parsedTags !== undefined) updateFields.etiquetas = parsedTags;
    if (body.empresa_id_sql !== undefined) {
      updateFields.empresa_id_sql = body.empresa_id_sql ? Number(body.empresa_id_sql) : null;
    }
    if (body.vacante_id_sql !== undefined) {
      updateFields.vacante_id_sql = body.vacante_id_sql ? Number(body.vacante_id_sql) : null;
    }

    const db = await getMongoDb();
    const updated = await db
      .collection('foro_publicaciones')
      .findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: updateFields },
        { returnDocument: 'after' }
      );

    if (!updated) {
      return NextResponse.json({ error: 'Publicación no encontrada' }, { status: 404 });
    }

    await logHybridEvent('MongoDB', 'ACTUALIZAR_PUBLICACION_FORO', { _id: id });
    return NextResponse.json({
      data: { ...updated, _id: updated._id.toString() },
      source: 'MongoDB Atlas (NoSQL)',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al actualizar publicación' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'ObjectId inválido' }, { status: 400 });
    }

    const body = await req.json();
    const db = await getMongoDb();
    const col = db.collection('foro_publicaciones');

    if (body.action === 'upvote') {
      const updated = await col.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $inc: { votos_utiles: 1 }, $set: { updated_at: new Date() } },
        { returnDocument: 'after' }
      );
      if (!updated) return NextResponse.json({ error: 'Publicación no encontrada' }, { status: 404 });
      return NextResponse.json({ data: { ...updated, _id: updated._id.toString() } });
    }

    if (body.action === 'add_comment') {
      if (!body.autor?.trim() || !body.texto?.trim()) {
        return NextResponse.json(
          { error: 'Autor y texto del comentario son requeridos.' },
          { status: 400 }
        );
      }

      const comment = {
        id: `c-${Date.now()}`,
        autor: body.autor.trim(),
        texto: body.texto.trim(),
        fecha: new Date(),
      };

      const updated = await col.findOneAndUpdate(
        { _id: new ObjectId(id) },
        {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          $push: { comentarios: comment } as any,
          $set: { updated_at: new Date() },
        },
        { returnDocument: 'after' }
      );
      if (!updated) return NextResponse.json({ error: 'Publicación no encontrada' }, { status: 404 });

      await logHybridEvent('MongoDB', 'COMENTARIO_FORO', { _id: id, autor: comment.autor });
      return NextResponse.json({ data: { ...updated, _id: updated._id.toString() } });
    }

    if (body.action === 'delete_comment' && body.commentId) {
      const updated = await col.findOneAndUpdate(
        { _id: new ObjectId(id) },
        {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          $pull: { comentarios: { id: body.commentId } } as any,
          $set: { updated_at: new Date() },
        },
        { returnDocument: 'after' }
      );
      if (!updated) return NextResponse.json({ error: 'Publicación no encontrada' }, { status: 404 });
      return NextResponse.json({ data: { ...updated, _id: updated._id.toString() } });
    }

    return NextResponse.json({ error: 'Acción PATCH no reconocida' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error en operación PATCH' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'ObjectId inválido' }, { status: 400 });
    }

    const db = await getMongoDb();
    const res = await db.collection('foro_publicaciones').deleteOne({ _id: new ObjectId(id) });
    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Publicación no encontrada' }, { status: 404 });
    }

    await logHybridEvent('MongoDB', 'ELIMINAR_PUBLICACION_FORO', { _id: id });
    return NextResponse.json({ deleted: true, id, source: 'MongoDB Atlas (NoSQL)' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Error al eliminar publicación' },
      { status: 500 }
    );
  }
}
