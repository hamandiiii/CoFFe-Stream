import { useCallback } from 'react';
import { Linking } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, AtSign, ExternalLink, Film, Ghost, Globe } from 'lucide-react-native';
import { Box } from '@/components/ui/box';
import { VStack } from '@/components/ui/vstack';
import { HStack } from '@/components/ui/hstack';
import { Heading } from '@/components/ui/heading';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ScrollView } from '@/components/ui/scroll-view';
import { Focusable } from '@/src/components/Focusable';
import { getAppVersion } from '@/src/utils/appVersion';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';
import { usePalette } from '@/src/hooks/usePalette';
import type { LucideIcon } from 'lucide-react-native';

interface Credit {
  name: string;
  description: string;
  url?: string;
  icon: LucideIcon;
}

const CREDITS: Credit[] = [
  {
    name: 'Instagram',
    description: '@3vyz',
    url: 'https://www.instagram.com/3vyz/',
    icon: AtSign,
  },
  {
    name: 'Snapchat',
    description: 'HAMANDIIII',
    url: 'https://www.snapchat.com/add/HAMANDIIII',
    icon: Ghost,
  },
  {
    name: 'Website',
    description: 'coffe-house-stream.pages.dev',
    url: 'https://coffe-house-stream.pages.dev/',
    icon: Globe,
  },
  {
    name: 'The Movie Database (TMDB)',
    description:
      'All movie & TV metadata, posters, and backdrops are provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.',
    url: 'https://www.themoviedb.org',
    icon: Film,
  },
];

export const CreditsScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { colors } = usePalette();

  const open = useCallback(async (url?: string) => {
    if (!url) return;
    const can = await Linking.canOpenURL(url);
    if (can) await Linking.openURL(url);
  }, []);

  return (
    <Box className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <HStack space="md" className="items-center px-4 py-3">
        <Focusable
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={12}
          className="rounded-full"
          focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
        >
          <Icon as={ArrowLeft} size="xl" className="text-foreground" />
        </Focusable>
        <Heading size="xl" bold className="text-foreground">
          Credits
        </Heading>
      </HStack>

      <ScrollView className="flex-1 px-4">
        <VStack space="lg" className="pb-10">
          <Text size="sm" className="text-muted-foreground">
            CoFFe House v{getAppVersion()} is built on the work of
            these projects and services.
          </Text>

          <VStack space="md">
            {CREDITS.map((credit) => (
              <Focusable
                key={credit.name}
                onPress={() => open(credit.url)}
                className="rounded-lg"
                focusedClassName={TV_FOCUS_BORDER_CLASSNAME}
              >
                <Box className="rounded-lg bg-card p-4">
                  <HStack className="items-center justify-between">
                    <HStack space="md" className="items-center flex-1 pr-3">
                      <Box
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 12,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: colors.surfaceAlt,
                          borderWidth: 1,
                          borderColor: colors.hairlineStrong,
                        }}
                      >
                        <Icon as={credit.icon} size="sm" color={colors.brand} />
                      </Box>
                      <Box className="flex-1">
                        <Heading size="sm" className="text-foreground">
                          {credit.name}
                        </Heading>
                        <Text size="sm" className="mt-1 text-muted-foreground">
                          {credit.description}
                        </Text>
                      </Box>
                    </HStack>
                    {credit.url && (
                      <Icon
                        as={ExternalLink}
                        size="sm"
                        className="text-muted-foreground"
                      />
                    )}
                  </HStack>
                </Box>
              </Focusable>
            ))}
          </VStack>
        </VStack>
      </ScrollView>
    </Box>
  );
};
