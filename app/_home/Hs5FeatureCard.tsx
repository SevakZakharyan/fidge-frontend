import Image from "next/image";

const Hs5FeatureCard = ({
  title,
  description,
  imageUrl,
  bgImageUrl,
  imgV,
}: {
  title: string;
  description: string;
  imageUrl: string;
  bgImageUrl: string;
  imgV?: string;
}) => {
  let classStyles = "dark:backdrop-blur-[50px]";
  if (imgV === "1") {
    classStyles += " rounded-tr-lg ";
  } else if (imgV === "2") {
    classStyles += " rounded-tr-[23px]";
  }

  return (
    <div className="hs5-f-container flex flex-col">
      <div className="pt-10 lg:px-10 px-6">
        <div>
          <span className="font-inter text-[28px] dark:text-[#EFEAFB] text-[#251354]">{title}</span>
        </div>

        <div className="pt-1.5">
          <span className="font-inter text-lg dark:text-[#999BAA] text-[#251354] leading-8">
            {description}
          </span>
        </div>
      </div>

      <div
        className="hs5-images h-full bg-no-repeat flex justify-center items-end"
        style={{
          backgroundImage: `url(${bgImageUrl})`,
          backgroundSize: "60% 60%",
          backgroundPosition: "140% 100%",
        }}
      >
        <div className={imgV === "1" ? "pb-[4rem] lg:pb-24" : ""}>
          <Image
            src={imageUrl}
            alt="feature"
            width={500}
            height={300}
            className={classStyles}
            style={{
              width: "100%",
              height: "auto",
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default Hs5FeatureCard;
