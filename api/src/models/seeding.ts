import { prisma } from "./index.js";


await prisma.stack.createMany({
  data: [
    { name: "React" },
    { name: "Node.js" },
    { name: "TypeScript" },
  ],
  skipDuplicates: true,
});

console.log("ça marche tabernacle !")