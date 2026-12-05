-- CreateTable
CREATE TABLE "BlankPrice" (
    "key" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlankPrice_pkey" PRIMARY KEY ("key")
);
