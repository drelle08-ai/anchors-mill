-- CreateTable
CREATE TABLE "BlankStock" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "garment" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlankStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlankMovement" (
    "id" SERIAL NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" TEXT NOT NULL,
    "garment" TEXT,
    "brand" TEXT,
    "color" TEXT,
    "size" TEXT,
    "quantity" INTEGER NOT NULL,
    "productId" TEXT,
    "note" TEXT,
    "fileHash" TEXT,

    CONSTRAINT "BlankMovement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BlankStock_key_size_key" ON "BlankStock"("key", "size");

-- CreateIndex
CREATE INDEX "BlankMovement_createdAt_idx" ON "BlankMovement"("createdAt");

-- CreateIndex
CREATE INDEX "BlankMovement_fileHash_idx" ON "BlankMovement"("fileHash");

