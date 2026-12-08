import Image from 'next/image'
import { notFound } from 'next/navigation'
import { requireAdminKonten } from '@/utils/admin/staff-auth'
import { DeleteConfirmButton } from '@/components/delete-confirm-button'
import { AlbumForm } from '../../album-form'
import { MultiPhotoUploadForm } from '../../photo-upload-form'
import { deleteFotoAction, updateFotoMetaAction } from '../../actions'

export default async function AdminGaleriEditPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { supabase } = await requireAdminKonten()

  const [{ data: album }, { data: photos }] = await Promise.all([
    supabase
      .from('album')
      .select('id, slug, judul, tanggal, deskripsi, sampul_url, status')
      .eq('id', id)
      .single(),
    supabase
      .from('foto')
      .select('id, berkas_foto, keterangan, urutan')
      .eq('album_id', id)
      .order('urutan', { ascending: true }),
  ])

  if (!album) notFound()

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-bold text-gray-900">Edit Album</h1>
        <p className="mt-1 text-sm text-gray-600">Perbarui detail album dan status publikasi.</p>
        <AlbumForm album={album} />
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-lg font-bold text-gray-900">Foto dalam Album ({photos?.length ?? 0})</h2>
        <MultiPhotoUploadForm albumId={album.id} />

        {photos && photos.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo) => {
              const isCover = album.sampul_url === photo.berkas_foto
              return (
                <div
                  key={photo.id}
                  className="flex flex-col justify-between rounded-xl border border-gray-200 p-3"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-gray-100">
                      <Image
                        src={photo.berkas_foto}
                        alt={photo.keterangan || album.judul}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover"
                      />
                      {isCover && (
                        <span className="absolute left-2 top-2 rounded bg-emerald-800 px-2 py-0.5 text-[10px] font-semibold text-white">
                          Sampul
                        </span>
                      )}
                    </div>

                    <form action={updateFotoMetaAction} className="mt-3 space-y-2">
                      <input type="hidden" name="foto_id" value={photo.id} />
                      <input type="hidden" name="album_id" value={album.id} />
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600">
                          Keterangan
                        </label>
                        <input
                          type="text"
                          name="keterangan"
                          defaultValue={photo.keterangan ?? ''}
                          placeholder="Keterangan foto..."
                          className="mt-0.5 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-20">
                          <label className="block text-[11px] font-medium text-gray-600">
                            Urutan
                          </label>
                          <input
                            type="number"
                            name="urutan"
                            defaultValue={photo.urutan}
                            className="mt-0.5 block w-full rounded border border-gray-300 px-2 py-1 text-xs"
                          />
                        </div>
                        <label className="mt-4 inline-flex items-center gap-1 text-xs text-gray-700">
                          <input
                            type="checkbox"
                            name="set_sampul"
                            value="1"
                            defaultChecked={isCover}
                          />
                          Jadikan sampul
                        </label>
                      </div>
                      <button
                        type="submit"
                        className="w-full rounded bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-800 hover:bg-gray-200"
                      >
                        Simpan Foto
                      </button>
                    </form>
                  </div>

                  <form action={deleteFotoAction} className="mt-2 border-t border-gray-100 pt-2 text-right">
                    <input type="hidden" name="foto_id" value={photo.id} />
                    <input type="hidden" name="album_id" value={album.id} />
                    <DeleteConfirmButton />
                  </form>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
