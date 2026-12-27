import Image from "next/image";

const Hs4FeatureCard = ({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) => {
  return (
    <div className="flex flex-col items-center font-inter">
      <div className="pb-4">
        <Image src={icon} alt="Future card" width={160} height={180} />
      </div>
      <div className="pb-4 text-center font-medium text-2xl text-[#251354] dark:text-[#EFEAFB]">
        {title}
      </div>
      <div className=" text-center text-lg text-[#251354] dark:text-[#999BAA] leading-[180%]">
        {description}
      </div>
    </div>
  );
};

export default Hs4FeatureCard;
