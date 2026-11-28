const { PrismaClient } = require('d:/ZK Software/Dev/zkwaconnect/ZKWAConnect-v4.0.6.1/zkwa_v4/node_modules/@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const org = await prisma.organization.findFirst({ select: { id: true } });
  const waba = await prisma.waba.findFirst({ where: { organizationId: org.id }, select: { id: true, wabaId: true } });
  console.log('Org:', org.id, 'Waba:', waba);

  const templateName = 'smeram_auth_otp';
  const language = 'en_US';
  const components = [
    { type: 'BODY', add_security_recommendation: true },
    { type: 'FOOTER', code_expiration_minutes: 10 },
    {
      type: 'BUTTONS',
      buttons: [
        {
          type: 'OTP',
          otp_type: 'ONE_TAP',
          text: 'Autofill Code',
          supported_apps: [
            {
              package_name: 'com.smeram.naturals',
              signature_hash: '4Za3kK+59jA'
            }
          ]
        }
      ]
    }
  ];

  const t = await prisma.template.upsert({
    where: {
      organizationId_name_language: {
        organizationId: org.id,
        name: templateName,
        language
      }
    },
    create: {
      organizationId: org.id,
      wabaId: waba.id,
      metaTemplateId: 'meta_tpl_' + Date.now(),
      name: templateName,
      language,
      category: 'AUTHENTICATION',
      status: 'APPROVED',
      content: '{{1}} is your verification code. For your security, do not share this code.',
      components
    },
    update: {
      category: 'AUTHENTICATION',
      status: 'APPROVED',
      content: '{{1}} is your verification code. For your security, do not share this code.',
      components
    }
  });

  console.log('Successfully upserted OTP template:', t.name, 'Category:', t.category, 'Status:', t.status);
}

run().catch(console.error).finally(() => prisma.$disconnect());
