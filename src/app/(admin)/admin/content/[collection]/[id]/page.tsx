import { notFound } from "next/navigation";
import { AdminPageHeader, FormActionBar, adminButtonClass, adminCheckRowClass, adminDangerButtonClass, adminHintClass, adminInputClass, adminLabelClass, adminPanelClass } from "@/components/admin/AdminUI";
import { AdminForm, ConfirmButton, SubmitButton } from "@/components/admin/AdminFormControls";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { RichField } from "@/components/admin/RichField";
import { hasPermission, requirePermission } from "@/lib/auth/dal";
import { fieldsFor, getCollection } from "@/lib/content/collections";
import { pageDefaults } from "@/lib/data/content-defaults";
import { emptyDoc, toArticleDoc, type ArticleDoc } from "@/lib/blog-body";
import { prisma } from "@/lib/db";
import { deleteContentItem, saveContentItem } from "../../actions";

export default async function ContentEditPage({ params }: { params: Promise<{ collection: string; id: string }> }) {
  const principal = await requirePermission("site_content.view");
  const { collection: collectionKey, id } = await params;
  const collection = getCollection(collectionKey);
  if (!collection) notFound();
  const isNew = id === "new";
  if (isNew) await requirePermission("site_content.update");
  if (isNew && collection.singleton) notFound();
  const row = isNew ? null : await prisma.contentItem.findFirst({ where: { id, collection: collection.key } });
  if (!isNew && !row) notFound();
  const fields = fieldsFor(collection, row?.key);
  const data = { ...(row?.key ? pageDefaults[row.key] : {}), ...(row?.data as Record<string, unknown> | undefined) };
  // Every image, because portfolio photos are often product photos.
  const media = await prisma.mediaAsset.findMany({ where: { kind: "IMAGE" }, orderBy: { createdAt: "desc" }, select: { id: true, altText: true, secureUrl: true } });
  const canUpdate = hasPermission(principal, "site_content.update");
  const title = isNew ? `New ${collection.singular}` : String(data[collection.titleField] ?? collection.singular);
  const field = `mt-1.5 ${adminInputClass}`;

  return (
    <div>
      <AdminPageHeader title={title} back={{ href: `/admin/content/${collection.key}`, label: collection.label }} />
      <AdminForm action={saveContentItem} className="space-y-6">
        <input type="hidden" name="collection" value={collection.key} />
        <input type="hidden" name="id" value={row?.id ?? ""} />
        <fieldset disabled={!canUpdate} className={`${adminPanelClass} space-y-5 p-5`}>
          {fields.map((item) => {
            const value = data[item.name];
            const hint = item.hint && <span className={adminHintClass}>{item.hint}</span>;
            if (item.type === "rich") return <div key={item.name}><p className={`${adminLabelClass} mb-1.5`}>{item.label}</p><RichField name={item.name} label={item.label} initialDoc={value ? toArticleDoc({ version: 2, doc: value as ArticleDoc }) : emptyDoc()} />{hint}</div>;
            if (item.type === "images") {
              const chosen = Array.isArray(value) ? value : [];
              return <div key={item.name}><p className={`${adminLabelClass} mb-1.5`}>{item.label}</p><ImagePicker name={item.name} label={item.label} media={media} multiple selected={media.filter(({ secureUrl }) => chosen.includes(secureUrl)).map(({ id }) => id)} />{hint}</div>;
            }
            if (item.type === "image") {
              // A saved image outside the library stays unless another is picked, so the form must not demand a choice.
              const selected = media.find(({ secureUrl }) => secureUrl === value);
              return <div key={item.name}><p className={`${adminLabelClass} mb-1.5`}>{item.label}</p><ImagePicker name={item.name} label={item.label} media={media} selected={selected ? [selected.id] : []} required={item.required && !value} eager={item.name === fields.find(({ type }) => type === "image")?.name} />{hint}</div>;
            }
            if (item.type === "checkbox") return <label key={item.name} className={`${adminCheckRowClass} items-center`}><input type="checkbox" name={item.name} defaultChecked={Boolean(value)} /> {item.label}</label>;
            if (item.type === "multiselect") return <fieldset key={item.name}><legend className={adminLabelClass}>{item.label}</legend><div className="mt-1.5 grid gap-2 sm:grid-cols-2">{item.options?.map((option) => <label key={option} className={`${adminCheckRowClass} items-center`}><input type="checkbox" name={item.name} value={option} defaultChecked={Array.isArray(value) && value.includes(option)} /> {option}</label>)}</div></fieldset>;
            if (item.type === "select") return <label key={item.name} className={adminLabelClass}>{item.label}<select name={item.name} defaultValue={String(value ?? item.options?.[0] ?? "")} required={item.required} className={field}>{item.options?.map((option) => <option key={option}>{option}</option>)}</select>{hint}</label>;
            if (item.type === "textarea") return <label key={item.name} className={adminLabelClass}>{item.label}<textarea name={item.name} defaultValue={String(value ?? "")} rows={4} required={item.required} className={field} />{hint}</label>;
            return <label key={item.name} className={adminLabelClass}>{item.label}<input name={item.name} type={item.type === "number" ? "number" : "text"} min={item.type === "number" ? 0 : undefined} defaultValue={String(value ?? (item.type === "number" ? 0 : ""))} required={item.required} className={field} />{hint}</label>;
          })}
          {!collection.singleton && <label className={`${adminCheckRowClass} items-center`}><input type="checkbox" name="enabled" defaultChecked={row?.enabled ?? true} /> Show on the site</label>}
        </fieldset>
        {canUpdate && (
          <FormActionBar>
            <SubmitButton className={adminButtonClass}>Save</SubmitButton>
            {row && !collection.singleton && <ConfirmButton formAction={deleteContentItem} formNoValidate confirmTitle={`Delete ${title}?`} confirmText="This removes it from your site. You can’t undo this." className={`ml-auto ${adminDangerButtonClass}`}>Delete</ConfirmButton>}
          </FormActionBar>
        )}
      </AdminForm>
    </div>
  );
}
