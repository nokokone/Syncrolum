import { prisma } from '../src/lib/server/prisma';

export interface RateSeedItem {
  countryCode: string;
  dialPrefix: string;
  channel: 'WHATSAPP' | 'SMS' | 'RCS';
  provider: 'WASENDER' | 'META' | 'ORANGE' | 'TERMII' | 'INFOBIP';
  costXof: number;
  sellPriceXof: number;
}

export const INITIAL_MESSAGING_RATES: RateSeedItem[] = [
  // Côte d'Ivoire (+225)
  {
    countryCode: 'CI',
    dialPrefix: '+225',
    channel: 'WHATSAPP',
    provider: 'WASENDER',
    costXof: 10,
    sellPriceXof: 15,
  },
  {
    countryCode: 'CI',
    dialPrefix: '+225',
    channel: 'WHATSAPP',
    provider: 'META',
    costXof: 25,
    sellPriceXof: 35,
  },
  {
    countryCode: 'CI',
    dialPrefix: '+225',
    channel: 'SMS',
    provider: 'ORANGE',
    costXof: 15,
    sellPriceXof: 20,
  },
  {
    countryCode: 'CI',
    dialPrefix: '+225',
    channel: 'SMS',
    provider: 'TERMII',
    costXof: 18,
    sellPriceXof: 25,
  },
  {
    countryCode: 'CI',
    dialPrefix: '+225',
    channel: 'SMS',
    provider: 'INFOBIP',
    costXof: 22,
    sellPriceXof: 30,
  },

  // Sénégal (+221)
  {
    countryCode: 'SN',
    dialPrefix: '+221',
    channel: 'WHATSAPP',
    provider: 'WASENDER',
    costXof: 10,
    sellPriceXof: 15,
  },
  {
    countryCode: 'SN',
    dialPrefix: '+221',
    channel: 'WHATSAPP',
    provider: 'META',
    costXof: 25,
    sellPriceXof: 35,
  },
  {
    countryCode: 'SN',
    dialPrefix: '+221',
    channel: 'SMS',
    provider: 'ORANGE',
    costXof: 15,
    sellPriceXof: 22,
  },
  {
    countryCode: 'SN',
    dialPrefix: '+221',
    channel: 'SMS',
    provider: 'INFOBIP',
    costXof: 22,
    sellPriceXof: 30,
  },

  // Cameroun (+237)
  {
    countryCode: 'CM',
    dialPrefix: '+237',
    channel: 'WHATSAPP',
    provider: 'WASENDER',
    costXof: 10,
    sellPriceXof: 15,
  },
  {
    countryCode: 'CM',
    dialPrefix: '+237',
    channel: 'WHATSAPP',
    provider: 'META',
    costXof: 25,
    sellPriceXof: 35,
  },
  {
    countryCode: 'CM',
    dialPrefix: '+237',
    channel: 'SMS',
    provider: 'ORANGE',
    costXof: 15,
    sellPriceXof: 22,
  },
  {
    countryCode: 'CM',
    dialPrefix: '+237',
    channel: 'SMS',
    provider: 'INFOBIP',
    costXof: 22,
    sellPriceXof: 30,
  },

  // Burkina Faso (+226)
  {
    countryCode: 'BF',
    dialPrefix: '+226',
    channel: 'WHATSAPP',
    provider: 'WASENDER',
    costXof: 10,
    sellPriceXof: 15,
  },
  {
    countryCode: 'BF',
    dialPrefix: '+226',
    channel: 'WHATSAPP',
    provider: 'META',
    costXof: 25,
    sellPriceXof: 35,
  },
  {
    countryCode: 'BF',
    dialPrefix: '+226',
    channel: 'SMS',
    provider: 'ORANGE',
    costXof: 16,
    sellPriceXof: 25,
  },

  // Mali (+223)
  {
    countryCode: 'ML',
    dialPrefix: '+223',
    channel: 'WHATSAPP',
    provider: 'WASENDER',
    costXof: 10,
    sellPriceXof: 15,
  },
  {
    countryCode: 'ML',
    dialPrefix: '+223',
    channel: 'WHATSAPP',
    provider: 'META',
    costXof: 25,
    sellPriceXof: 35,
  },
  {
    countryCode: 'ML',
    dialPrefix: '+223',
    channel: 'SMS',
    provider: 'ORANGE',
    costXof: 16,
    sellPriceXof: 25,
  },

  // France & Europe (+33)
  {
    countryCode: 'FR',
    dialPrefix: '+33',
    channel: 'WHATSAPP',
    provider: 'WASENDER',
    costXof: 10,
    sellPriceXof: 15,
  },
  {
    countryCode: 'FR',
    dialPrefix: '+33',
    channel: 'WHATSAPP',
    provider: 'META',
    costXof: 25,
    sellPriceXof: 35,
  },
  {
    countryCode: 'FR',
    dialPrefix: '+33',
    channel: 'SMS',
    provider: 'INFOBIP',
    costXof: 30,
    sellPriceXof: 45,
  },
];

export async function seedMessagingRates() {
  console.log('📡 [Smart Router] Seeding initial messaging rates...');
  let upsertCount = 0;

  for (const rate of INITIAL_MESSAGING_RATES) {
    await prisma.messagingRate.upsert({
      where: {
        countryCode_channel_provider: {
          countryCode: rate.countryCode,
          channel: rate.channel,
          provider: rate.provider,
        },
      },
      update: {
        dialPrefix: rate.dialPrefix,
        costXof: rate.costXof,
        sellPriceXof: rate.sellPriceXof,
        isActive: true,
      },
      create: {
        countryCode: rate.countryCode,
        dialPrefix: rate.dialPrefix,
        channel: rate.channel,
        provider: rate.provider,
        costXof: rate.costXof,
        sellPriceXof: rate.sellPriceXof,
        isActive: true,
      },
    });
    upsertCount++;
  }

  console.log(`✅ [Smart Router] ${upsertCount} grilles tarifaires configurées avec succès !`);
}

if (require.main === module) {
  seedMessagingRates()
    .catch((err) => {
      console.error('❌ Erreur seeding messaging rates:', err);
      process.exit(1);
    })
    .finally(() => {
      void prisma.$disconnect();
    });
}
