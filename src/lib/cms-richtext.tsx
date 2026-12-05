import React from 'react'
import CtaBlockComponent from '@/blocks/CtaBlock/Component'
import ContactBlockComponent from '@/blocks/ContactBlock/Component'
import PricingTableBlockComponent from '@/blocks/PricingTableBlock/Component'
import QrCodeBlockComponent from '@/blocks/QrCodeBlock/Component'
import AppStoreButtonsBlockComponent from '@/blocks/AppStoreButtonsBlock/Component'
import AddressBlockComponent from '@/blocks/AddressBlock/Component'
import TaskTableBlockComponent from '@/blocks/TaskTableBlock/Component'
import QuoteBlockComponent from '@/blocks/QuoteBlock/Component'
import DocumentCardsBlockComponent from '@/blocks/DocumentCardsBlock/Component'
import FactsBlockComponent from '@/blocks/FactsBlock/Component'
import OptionCardsBlockComponent from '@/blocks/OptionCardsBlock/Component'
import PackageTiersBlockComponent from '@/blocks/PackageTiersBlock/Component'
import AdFormatsBlockComponent from '@/blocks/AdFormatsBlock/Component'
import BoardMembersBlockComponent from '@/blocks/BoardMembersBlock/Component'
import TeamDirectoryBlockComponent from '@/blocks/TeamDirectoryBlock/Component'
import OrgChartBlockComponent from '@/blocks/OrgChartBlock/Component'
import SectionHeaderBlockComponent from '@/blocks/SectionHeaderBlock/Component'
import ProductGridBlockComponent from '@/blocks/ProductGridBlock/Component'
import FeatureCardBlockComponent from '@/blocks/FeatureCardBlock/Component'
import MembershipBlockComponent from '@/blocks/MembershipBlock/Component'
import PhotoSummaryBlockComponent from '@/blocks/PhotoSummaryBlock/Component'
import InfoCardsBlockComponent from '@/blocks/InfoCardsBlock/Component'
import PathwayBlockComponent from '@/blocks/PathwayBlock/Component'
import LinkBarBlockComponent from '@/blocks/LinkBarBlock/Component'
import WhatsappRequestBlockComponent from '@/blocks/WhatsappRequestBlock/Component'
import { defaultJSXConverters } from '@/lib/richtext'
import type { JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'

// Renders the custom richText blocks (cards, pricing, contact, ...) on CMS pages and audience pages.
export const cmsJsxConverters: JSXConvertersFunction = (args) => ({
  ...defaultJSXConverters(args),
  blocks: {
    ...defaultJSXConverters(args).blocks,
    ctaBlock: ({ node }: { node: any }) => (
      <CtaBlockComponent buttonLabel={node.fields.buttonLabel} buttonUrl={node.fields.buttonUrl} />
    ),
    contactBlock: ({ node }: { node: any }) => (
      <ContactBlockComponent heading={node.fields.heading} contacts={node.fields.contacts} />
    ),
    pricingTableBlock: ({ node }: { node: any }) => (
      <PricingTableBlockComponent rows={node.fields.rows} />
    ),
    qrCodeBlock: ({ node }: { node: any }) => (
      <QrCodeBlockComponent url={node.fields.url} label={node.fields.label} />
    ),
    appStoreButtonsBlock: ({ node }: { node: any }) => (
      <AppStoreButtonsBlockComponent
        appStoreUrl={node.fields.appStoreUrl}
        playStoreUrl={node.fields.playStoreUrl}
      />
    ),
    addressBlock: ({ node }: { node: any }) => (
      <AddressBlockComponent
        name={node.fields.name}
        address={node.fields.address}
        phone={node.fields.phone}
        plusCode={node.fields.plusCode}
        mapsUrl={node.fields.mapsUrl}
        websiteUrl={node.fields.websiteUrl}
      />
    ),
    taskTableBlock: ({ node }: { node: any }) => (
      <TaskTableBlockComponent heading={node.fields.heading} rows={node.fields.rows} />
    ),
    quoteBlock: ({ node }: { node: any }) => <QuoteBlockComponent text={node.fields.text} />,
    factsBlock: ({ node }: { node: any }) => <FactsBlockComponent items={node.fields.items} />,
    optionCardsBlock: ({ node }: { node: any }) => (
      <OptionCardsBlockComponent cards={node.fields.cards} variant={node.fields.variant} />
    ),
    sectionHeaderBlock: ({ node }: { node: any }) => (
      <SectionHeaderBlockComponent
        eyebrow={node.fields.eyebrow}
        title={node.fields.title}
        intro={node.fields.intro}
      />
    ),
    membershipBlock: ({ node }: { node: any }) => (
      <MembershipBlockComponent
        intro={node.fields.intro}
        choiceTitle={node.fields.choiceTitle}
        season={node.fields.season}
        feesNote={node.fields.feesNote}
        groups={node.fields.groups}
        volunteer={node.fields.volunteer}
        cancel={node.fields.cancel}
      />
    ),
    photoSummaryBlock: ({ node }: { node: any }) => (
      <PhotoSummaryBlockComponent
        image={node.fields.image}
        title={node.fields.title}
        text={node.fields.text}
        items={node.fields.items}
        buttonLabel={node.fields.buttonLabel}
        buttonUrl={node.fields.buttonUrl}
        showBram={node.fields.showBram}
      />
    ),
    infoCardsBlock: ({ node }: { node: any }) => (
      <InfoCardsBlockComponent cards={node.fields.cards} />
    ),
    pathwayBlock: ({ node }: { node: any }) => (
      <PathwayBlockComponent
        title={node.fields.title}
        intro={node.fields.intro}
        steps={node.fields.steps}
      />
    ),
    whatsappRequestBlock: () => <WhatsappRequestBlockComponent />,
    linkBarBlock: ({ node }: { node: any }) => (
      <LinkBarBlockComponent
        icon={node.fields.icon}
        text={node.fields.text}
        buttonLabel={node.fields.buttonLabel}
        buttonUrl={node.fields.buttonUrl}
      />
    ),
    packageTiersBlock: ({ node }: { node: any }) => (
      <PackageTiersBlockComponent tiers={node.fields.tiers} />
    ),
    adFormatsBlock: ({ node }: { node: any }) => (
      <AdFormatsBlockComponent
        heading={node.fields.heading}
        description={node.fields.description}
        formats={node.fields.formats}
      />
    ),
    productGridBlock: ({ node }: { node: any }) => (
      <ProductGridBlockComponent
        title={node.fields.title}
        showHowToOrder={node.fields.showHowToOrder}
      />
    ),
    featureCardBlock: ({ node }: { node: any }) => (
      <FeatureCardBlockComponent
        eyebrow={node.fields.eyebrow}
        title={node.fields.title}
        text={node.fields.text}
        image={node.fields.image}
        buttonLabel={node.fields.buttonLabel}
        url={node.fields.url}
      />
    ),
    boardMembersBlock: ({ node }: { node: any }) => (
      <BoardMembersBlockComponent members={node.fields.members} />
    ),
    teamDirectoryBlock: ({ node }: { node: any }) => (
      <TeamDirectoryBlockComponent units={node.fields.units} />
    ),
    orgChartBlock: ({ node }: { node: any }) => (
      <OrgChartBlockComponent
        top={node.fields.top}
        middle={node.fields.middle}
        columns={node.fields.columns}
      />
    ),
    documentCardsBlock: ({ node }: { node: any }) => (
      <DocumentCardsBlockComponent
        title={node.fields.title}
        format={node.fields.format}
        intro={node.fields.intro}
        rows={node.fields.rows}
      />
    ),
  },
})
