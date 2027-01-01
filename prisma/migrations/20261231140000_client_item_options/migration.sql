-- Brand options a client can choose for a mockup.

-- CreateTable
CREATE TABLE "ClientItemOption" (
    "id" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientItemOption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ClientItemOption_itemId_brand_key" ON "ClientItemOption"("itemId", "brand");

-- AddForeignKey
ALTER TABLE "ClientItemOption" ADD CONSTRAINT "ClientItemOption_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "ClientItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
