import dynamic from "next/dynamic";
import Image from "next/image";
import React from "react";
const Output = dynamic(
  async () => (await import("editorjs-react-renderer")).default,
  {
    ssr: false,
  }
);
interface EditorOutputProps {
  content: any;
}

const style = {
  paragraph: {
    padding: "0.5rem",
    fontSize: "0.75rem",
    lineHeight: "0.875rem",
  },
};

function CustomImageRenderer(data: any) {
    const src = data.file.url;
    return (
        <div className="relative w-full max-w-lg mx-auto my-4">
            <div className="relative w-full h-64 bg-muted rounded-lg overflow-hidden">
                <Image
                    alt="Image"
                    fill
                    className="object-cover opacity-0 transition-opacity duration-300"
                    src={src}
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    priority={false}
                    placeholder="blur"
                    blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R+IRjWjBqO6O2mhP//Z"
                    onLoad={(e) => {
                        e.currentTarget.classList.remove('opacity-0');
                        e.currentTarget.classList.add('opacity-100');
                    }}
                />
            </div>
        </div>
    );
}

function CustomCodeRenderer({data}: any) {
  return (
    <pre className="bg-gray-800 rounded-md">
      <code className="text-gray-100 text-xs">
        {data.code}
      </code>
    </pre>
  )
}

const renderers = {
  image: CustomImageRenderer,
  code: CustomCodeRenderer,
};

const EditorOutput = ({ content }: EditorOutputProps) => {
  return (
    <Output
      data={content}
      style={style}
      className="text-xs"
      renderer={renderers}
    ></Output>
  );
};

export default EditorOutput;
