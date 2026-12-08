-- CreateTable
CREATE TABLE `setores_instrumento` (
    `id` VARCHAR(100) NOT NULL,
    `descricao` VARCHAR(100) NOT NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `setores_instrumento_descricao_key`(`descricao`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4;

-- AlterTable
ALTER TABLE `instrumentos`
    ADD COLUMN `setor_origem_id` VARCHAR(100) NULL,
    ADD COLUMN `setor_atual_id` VARCHAR(100) NULL,
    ADD COLUMN `com_quem` VARCHAR(100) NULL,
    ADD COLUMN `local_exato` VARCHAR(100) NULL,
    ADD COLUMN `movimentado_em` DATETIME(3) NULL,
    ADD COLUMN `retorno_previsto` DATE NULL;

-- CreateTable
CREATE TABLE `instrumentos_movimentacoes` (
    `id` VARCHAR(100) NOT NULL,
    `instrumento_id` VARCHAR(100) NOT NULL,
    `setor_origem_id` VARCHAR(100) NULL,
    `setor_destino_id` VARCHAR(100) NOT NULL,
    `quem` VARCHAR(100) NOT NULL,
    `local_exato` VARCHAR(100) NULL,
    `usuario_id` VARCHAR(100) NULL,
    `data_cadastro` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4;

-- AddForeignKey
ALTER TABLE `instrumentos` ADD CONSTRAINT `instrumentos_setor_origem_id_fkey` FOREIGN KEY (`setor_origem_id`) REFERENCES `setores_instrumento`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instrumentos` ADD CONSTRAINT `instrumentos_setor_atual_id_fkey` FOREIGN KEY (`setor_atual_id`) REFERENCES `setores_instrumento`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instrumentos_movimentacoes` ADD CONSTRAINT `instrumentos_movimentacoes_instrumento_id_fkey` FOREIGN KEY (`instrumento_id`) REFERENCES `instrumentos`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instrumentos_movimentacoes` ADD CONSTRAINT `instrumentos_movimentacoes_setor_origem_id_fkey` FOREIGN KEY (`setor_origem_id`) REFERENCES `setores_instrumento`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instrumentos_movimentacoes` ADD CONSTRAINT `instrumentos_movimentacoes_setor_destino_id_fkey` FOREIGN KEY (`setor_destino_id`) REFERENCES `setores_instrumento`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `instrumentos_movimentacoes` ADD CONSTRAINT `instrumentos_movimentacoes_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
