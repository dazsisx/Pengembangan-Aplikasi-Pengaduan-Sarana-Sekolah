import { useState, useEffect } from "react";
import Image from "next/image";
function Preview({ file, remove }) {
  const [url, set] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => set(reader.result);
    reader.readAsDataURL(file);
    return () => reader.abort();
  }, [file]);
  return (
    <div>
      {url && (
        <Image unoptimized src={url} width={110} height={90} alt={file.name} />
      )}
      <button type="button" onClick={remove}>
        Hapus
      </button>
    </div>
  );
}
export function Upload({ files, set, tell, required = false, limit = 3 }) {
  function add(list) {
    const all = files.concat([...list]);
    if (
      all.length > limit ||
      all.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5242880,
      )
    )
      return tell(
        "Maksimal " + limit + " foto JPG, PNG atau WebP, masing-masing 5 MiB.",
      );
    tell("");
    set(all);
  }
  return (
    <>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          add(e.dataTransfer.files);
        }}
      >
        Seret foto ke sini atau pilih file
        <br />
        <small>
          {required ? "Wajib" : "Opsional"}, maksimal {limit} foto JPG, PNG,
          atau WebP, 5 MiB per foto
        </small>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      <div className="row previews">
        {files.map((file, i) => (
          <Preview
            file={file}
            key={i + file.name}
            remove={() => set(files.filter((_, j) => i !== j))}
          />
        ))}
      </div>
    </>
  );
}
