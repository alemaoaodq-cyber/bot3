require('dotenv').config();

const discordTranscripts = require('discord-html-transcripts');

const {
Client,
GatewayIntentBits,
PermissionsBitField,
ChannelType,
EmbedBuilder,
ActionRowBuilder,
ButtonBuilder,
ButtonStyle,
StringSelectMenuBuilder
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

const recrutamentos = new Map();

const perguntas = [
"Qual seu nick no Roblox?",
"Qual sua idade?",
"Possui microfone?",
"Já participou de algum clã?",
"Quanto tempo joga Entrenched?",
"Qual sua experiência militar RP?",
"Por que deseja entrar para a GOC?",
"Aceita seguir regras e hierarquia?"
];

client.once('ready', async () => {

```
console.log(`${client.user.tag} ONLINE`);

const canal = await client.channels.fetch(
    process.env.RECRUTAMENTO_CHANNEL
);

const mensagens = await canal.messages.fetch({ limit: 10 });

const existe = mensagens.find(
    m =>
        m.author.id === client.user.id &&
        m.components.length > 0
);

if (existe) return;

const embed = new EmbedBuilder()
.setTitle('🫡 CENTRAL DE RECRUTAMENTO GOC')
.setDescription(`
```

Bem-vindo ao sistema oficial de recrutamento da GOC.

Clique no botão abaixo para iniciar seu recrutamento.

🔵 Sistema privado
🔵 Atendimento militar
🔵 Avaliação oficial
🔵 Hierarquia militar GOC
`)
.setColor('#001f4d')
.setFooter({
text: 'GOC • Sistema Militar'
});

```
const row = new ActionRowBuilder()
.addComponents(
    new ButtonBuilder()
    .setCustomId('recrutar')
    .setLabel('Iniciar recrutamento')
    .setStyle(ButtonStyle.Primary)
);

canal.send({
    embeds: [embed],
    components: [row]
});
```

});

client.on('interactionCreate', async (interaction) => {

```
if (interaction.isButton()) {

    if (interaction.customId === 'recrutar') {

        if (cooldown.has(interaction.user.id)) {
            return interaction.reply({
                content: '⏰ Aguarde antes de iniciar outro recrutamento.',
                ephemeral: true
            });
        }

        const existente = interaction.guild.channels.cache.find(
            c =>
                c.name ===
                `recrutamento-${interaction.user.username.toLowerCase()}`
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

        recrutamentos.set(canal.id, {
            userId: interaction.user.id,
            respostas: [],
            etapa: 0
        });

        await interaction.reply({
            content: `✅ Seu recrutamento foi criado: ${canal}`,
            ephemeral: true
        });

        const embedInicio = new EmbedBuilder()
        .setTitle('🫡 RECRUTAMENTO GOC INICIADO')
        .setDescription(`
```

Responda todas as perguntas abaixo.

⚠️ Respostas troll ou inadequadas resultarão em reprovação.
`)
.setColor('#001f4d');

```
        await canal.send({
            content: `${interaction.user}`,
            embeds: [embedInicio]
        });

        const perguntaEmbed = new EmbedBuilder()
        .setTitle('📋 Pergunta 1')
        .setDescription(perguntas[0])
        .setColor('#001f4d');

        await canal.send({
            embeds: [perguntaEmbed]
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
            await membro.send(
                '✅ Você foi aprovado no recrutamento da GOC.'
            );
        } catch {}

        const attachment =
            await discordTranscripts.createTranscript(
                interaction.channel
            );

        const logChannel = await client.channels.fetch(
            process.env.LOG_CHANNEL
        );

        await logChannel.send({
            content: `
```

✅ RECRUTAMENTO APROVADO

👤 Usuário: ${membro.user.tag}
🛡️ Staff: ${interaction.user.tag}
`,
files: [attachment]
});

```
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
            await membro.send(
                '❌ Você foi reprovado no recrutamento da GOC.'
            );
        } catch {}

        const attachment =
            await discordTranscripts.createTranscript(
                interaction.channel
            );

        const logChannel = await client.channels.fetch(
            process.env.LOG_CHANNEL
        );

        await logChannel.send({
            content: `
```

❌ RECRUTAMENTO REPROVADO

👤 Usuário: ${membro.user.tag}
🛡️ Staff: ${interaction.user.tag}
`,
files: [attachment]
});

```
        await interaction.reply({
            content: '❌ Recrutamento reprovado.'
        });

        setTimeout(() => {
            interaction.channel.delete();
        }, 5000);

    }

}

if (interaction.isStringSelectMenu()) {

    if (interaction.customId === 'dias_select') {

        await interaction.reply({
            content: `✅ Dias selecionados: ${interaction.values.join(', ')}`,
            ephemeral: true
        });

    }

}
```

});

client.on('messageCreate', async (message) => {

```
if (message.author.bot) return;

const recrutamento = recrutamentos.get(message.channel.id);

if (!recrutamento) return;

if (message.author.id !== recrutamento.userId) return;

recrutamento.respostas.push({
    pergunta: perguntas[recrutamento.etapa],
    resposta: message.content
});

recrutamento.etapa++;

if (recrutamento.etapa === 2) {

    const diasEmbed = new EmbedBuilder()
    .setTitle('📅 Dias disponíveis')
    .setDescription(
        'Selecione os dias que você consegue participar.'
    )
    .setColor('#001f4d');

    const menu = new StringSelectMenuBuilder()
    .setCustomId('dias_select')
    .setPlaceholder('Selecione os dias')
    .setMinValues(1)
    .setMaxValues(7)
    .addOptions([
        {
            label: 'Segunda-feira',
            value: 'Segunda'
        },
        {
            label: 'Terça-feira',
            value: 'Terça'
        },
        {
            label: 'Quarta-feira',
            value: 'Quarta'
        },
        {
            label: 'Quinta-feira',
            value: 'Quinta'
        },
        {
            label: 'Sexta-feira',
            value: 'Sexta'
        },
        {
            label: 'Sábado',
            value: 'Sábado'
        },
        {
            label: 'Domingo',
            value: 'Domingo'
        }
    ]);

    const row = new ActionRowBuilder()
    .addComponents(menu);

    await message.channel.send({
        embeds: [diasEmbed],
        components: [row]
    });

}

if (recrutamento.etapa >= perguntas.length) {

    const resultado = recrutamento.respostas.map(r =>
        `**${r.pergunta}**\n${r.resposta}`
    ).join('\n\n');

    const finalEmbed = new EmbedBuilder()
    .setTitle('📑 RECRUTAMENTO FINALIZADO')
    .setDescription(resultado.substring(0, 4000))
    .addFields(
        {
            name: 'Usuário',
            value: `${message.author}`
        },
        {
            name: 'Status',
            value: '⏳ Aguardando avaliação'
        }
    )
    .setColor('#001f4d');

    const buttons = new ActionRowBuilder()
    .addComponents(
        new ButtonBuilder()
        .setCustomId(`aprovar_${message.author.id}`)
        .setLabel('Aprovar')
        .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
        .setCustomId(`reprovar_${message.author.id}`)
        .setLabel('Reprovar')
        .setStyle(ButtonStyle.Danger)
    );

    await message.channel.send({
        embeds: [finalEmbed],
        components: [buttons]
    });

    recrutamentos.delete(message.channel.id);

    return;
}

const perguntaEmbed = new EmbedBuilder()
.setTitle(`📋 Pergunta ${recrutamento.etapa + 1}`)
.setDescription(perguntas[recrutamento.etapa])
.setColor('#001f4d');

await message.channel.send({
    embeds: [perguntaEmbed]
});
```

});

process.on('unhandledRejection', console.error);
process.on('uncaughtException', console.error);

client.login(process.env.TOKEN);
