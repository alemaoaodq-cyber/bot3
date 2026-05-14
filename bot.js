require('dotenv').config();

const {
    Client,
    GatewayIntentBits,
    PermissionsBitField,
    ChannelType,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages
    ]
});

const STAFF_ROLES = process.env.STAFF_ROLE.split(",");
const APROVADO_ROLES = process.env.APROVADO_ROLE.split(",");

const cooldown = new Set();

const perguntas = [
    "Qual seu nick no Roblox?",
    "Qual sua idade?",
    "Possui microfone?",
    "Já participou de algum clã?",
    "Quanto tempo joga?",
    "Por que deseja entrar para a GOC?",
    "Aceita seguir regras e hierarquia?",
    "Qual seu fuso horário?",
    "Quanto tempo fica online?",
    "Possui experiência militar RP?"
];

client.once('ready', async () => {

    console.log(`${client.user.tag} online.`);

    const canal = await client.channels.fetch(process.env.RECRUTAMENTO_CHANNEL);

    const embed = new EmbedBuilder()
    .setTitle('🫡 Sistema de Recrutamento GOC')
    .setDescription(`
Olá, Estou aqui para Criar seu recrutamento!

Clique no botão abaixo para iniciar o seu Recrutamento!
`)
    .setColor('#001f4d')
    .setFooter({
        text: 'GOC • Sistema Militar'
    });

    const row = new ActionRowBuilder()
    .addComponents(
        new ButtonBuilder()
        .setCustomId('iniciar_recrutamento')
        .setLabel('Iniciar recrutamento')
        .setStyle(ButtonStyle.Primary)
    );

    canal.send({
        embeds: [embed],
        components: [row]
    });

});

client.on('interactionCreate', async (interaction) => {

    if (!interaction.isButton()) return;

    if (interaction.customId === 'iniciar_recrutamento') {

        if (cooldown.has(interaction.user.id)) {
            return interaction.reply({
                content: '⏰ Aguarde antes de iniciar outro recrutamento.',
                ephemeral: true
            });
        }

        const existente = interaction.guild.channels.cache.find(
            c => c.name === `recrutamento-${interaction.user.username.toLowerCase()}`
        );

        if (existente) {
            return interaction.reply({
                content: '❌ Você já possui um recrutamento aberto.',
                ephemeral: true
            });
        }

        cooldown.add(interaction.user.id);

        setTimeout(() => {
            cooldown.delete(interaction.user.id);
        }, 30000);

        const permissoes = [
            {
                id: interaction.guild.id,
                deny: [PermissionsBitField.Flags.ViewChannel]
            },
            {
                id: interaction.user.id,
                allow: [
                    PermissionsBitField.Flags.ViewChannel,
                    PermissionsBitField.Flags.SendMessages
                ]
            }
        ];

        STAFF_ROLES.forEach(role => {
            permissoes.push({
                id: role,
                allow: [
                    PermissionsBitField.Flags.ViewChannel,
                    PermissionsBitField.Flags.SendMessages
                ]
            });
        });

        const canal = await interaction.guild.channels.create({
            name: `recrutamento-${interaction.user.username}`,
            type: ChannelType.GuildText,
            permissionOverwrites: permissoes
        });

        await interaction.reply({
            content: `✅ Seu recrutamento foi criado: ${canal}`,
            ephemeral: true
        });

        const embedInicio = new EmbedBuilder()
        .setTitle('[GOC] Sistema de recrutamento iniciado')
        .setDescription('Responda todas as perguntas abaixo.')
        .setColor('#001f4d');

        const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
            .setCustomId('cancelar')
            .setLabel('Cancelar')
            .setStyle(ButtonStyle.Danger)
        );

        await canal.send({
            content: `${interaction.user}`,
            embeds: [embedInicio],
            components: [row]
        });

        const respostas = [];

        for (let i = 0; i < perguntas.length; i++) {

            const perguntaEmbed = new EmbedBuilder()
            .setTitle(`📋 Pergunta ${i + 1}`)
            .setDescription(perguntas[i])
            .setColor('#001f4d');

            await canal.send({
                embeds: [perguntaEmbed]
            });

            const collected = await canal.awaitMessages({
                filter: m => m.author.id === interaction.user.id,
                max: 1,
                time: 300000
            });

            const resposta = collected.first()
                ? collected.first().content
                : 'Não respondeu.';

            respostas.push({
                pergunta: perguntas[i],
                resposta
            });

        }

        const resultado = respostas.map(r =>
            `**${r.pergunta}**\n${r.resposta}`
        ).join('\n\n');

        const finalEmbed = new EmbedBuilder()
        .setTitle('📑 Recrutamento Finalizado')
        .addFields(
            {
                name: 'Usuário',
                value: `${interaction.user}`
            },
            {
                name: 'Data',
                value: `<t:${Math.floor(Date.now() / 1000)}:F>`
            },
            {
                name: 'Status',
                value: '⏳ Aguardando avaliação'
            }
        )
        .setDescription(resultado.substring(0, 4000))
        .setColor('#001f4d');

        const staffButtons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
            .setCustomId(`aprovar_${interaction.user.id}`)
            .setLabel('Aprovar')
            .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
            .setCustomId(`reprovar_${interaction.user.id}`)
            .setLabel('Reprovar')
            .setStyle(ButtonStyle.Danger)
        );

        await canal.send({
            embeds: [finalEmbed],
            components: [staffButtons]
        });

    }

    if (interaction.customId.startsWith('aprovar_')) {

        const autorizado = STAFF_ROLES.some(role =>
            interaction.member.roles.cache.has(role)
        );

        if (!autorizado) {
            return interaction.reply({
                content: '❌ Sem permissão.',
                ephemeral: true
            });
        }

        const userId = interaction.customId.split('_')[1];

        const membro = await interaction.guild.members.fetch(userId);

        for (const role of APROVADO_ROLES) {
            await membro.roles.add(role);
        }

        try {
            await membro.send('✅ Você foi aprovado na GOC.');
        } catch {}

        const logChannel = await client.channels.fetch(process.env.LOG_CHANNEL);

        logChannel.send(`
✅ RECRUTAMENTO APROVADO

👤 Usuário: ${membro.user.tag}
🛡️ Staff: ${interaction.user.tag}
        `);

        await interaction.reply({
            content: '✅ Recrutamento aprovado.'
        });

        setTimeout(() => {
            interaction.channel.delete();
        }, 5000);

    }

    if (interaction.customId.startsWith('reprovar_')) {

        const autorizado = STAFF_ROLES.some(role =>
            interaction.member.roles.cache.has(role)
        );

        if (!autorizado) {
            return interaction.reply({
                content: '❌ Sem permissão.',
                ephemeral: true
            });
        }

        const userId = interaction.customId.split('_')[1];

        const membro = await interaction.guild.members.fetch(userId);

        try {
            await membro.send('❌ Você foi reprovado na GOC.');
        } catch {}

        const logChannel = await client.channels.fetch(process.env.LOG_CHANNEL);

        logChannel.send(`
❌ RECRUTAMENTO REPROVADO

👤 Usuário: ${membro.user.tag}
🛡️ Staff: ${interaction.user.tag}
        `);

        await interaction.reply({
            content: '❌ Recrutamento reprovado.'
        });

        setTimeout(() => {
            interaction.channel.delete();
        }, 5000);

    }

    if (interaction.customId === 'cancelar') {

        await interaction.reply({
            content: '❌ Recrutamento cancelado.'
        });

        setTimeout(() => {
            interaction.channel.delete();
        }, 3000);

    }

});

client.login(process.env.TOKEN);