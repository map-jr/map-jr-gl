<script setup lang="ts">
import type {ContentNavigationItem} from '@nuxt/content';
import type {DocsPage} from '~/composables/useDocs';

const {site} = useAppConfig();
const {sections} = await useDocs();

// The title of a group is text of the page, and the title of a section is a label in capitals.
const groupTitle = {trigger: 'normal-case! tracking-normal! font-sans! text-[0.8125rem]! font-semibold! text-default!'};
const link = (page: DocsPage) => ({title: page.title, path: page.path});
// The navigation at the left and in the menu of a phone: each section that has pages, with its pages below it. The pages of
// a section with groups are below the title of their group.
const navigation = computed<ContentNavigationItem[]>(() => sections.value
    .filter(section => section.pages.length)
    .map(section => ({
        title: section.title,
        path: section.path ?? section.pages[0]!.path,
        children: section.groups?.map(group => ({title: group.title, path: group.pages[0]!.path, ui: groupTitle, children: group.pages.map(link)})) ?? section.pages.map(link),
    })));
provide('navigation', navigation);

// The text of the pages for the search. The browser loads it when the application has started.
const {data: files} = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), {server: false});

useHead({titleTemplate: title => title && title !== site.name ? `${title} · ${site.name}` : site.name});
useSeoMeta({description: site.description, ogSiteName: site.name});
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator color="var(--ui-primary)" :height="2" />
    <SiteHeader :navigation="navigation" />
    <UMain>
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </UMain>
    <SiteFooter />
    <ClientOnly>
      <LazyUContentSearch :files="files" :navigation="navigation" :fuse="{resultLimit: 30}" />
    </ClientOnly>
  </UApp>
</template>
