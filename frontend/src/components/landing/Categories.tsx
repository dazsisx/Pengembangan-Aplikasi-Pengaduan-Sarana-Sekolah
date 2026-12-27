import Image from "next/image";
const categories = [
  "Elektronik",
  "Furnitur",
  "Bangunan",
  "Sanitasi",
  "Olahraga",
];

export function Categories() {
  return (
    <section id="kategori">
      <div className="wrap block">
        <h2>Apa yang bisa dilaporkan?</h2>
        <ul className="categories">
          {categories.map((name) => (
            <li key={name}>
              <Image
                src={"/" + name.toLowerCase() + ".webp"}
                width={250}
                height={354}
                alt=""
                unoptimized
              />
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
