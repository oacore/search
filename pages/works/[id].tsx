import React from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'

import log from 'utils/logger'
import { fetchWork, fetchWorkOutputs } from 'api/works'
import { fetchCitations } from 'api/outputs'
import { useStore } from 'store'
import Meta from 'modules/meta'
import Template from 'templates/output'
import Error404 from 'templates/error/404'
import { findUrlsByType } from 'utils/helpers'
import { checkLogo, checkMembership } from 'utils/data-providers-transform'
import Header from 'components/layout/header'

const LOCALE = 'en-GB'
const CITATION_STYLES = ['apa', 'bibtex']

export async function getServerSideProps({
  params: routeParams,
  query: searchParams,
  req,
}: any) {
  const { id } = routeParams
  const { t } = searchParams

  const data: any = {}

  try {
    const rawWork = await fetchWork(id, t)
    const { fullText: _, ...work } = rawWork
    const outputs = await fetchWorkOutputs(id)

    const transformedOutputs = await Promise.all(
      outputs.map(async (output: any) => {
        const articleWithUrls = findUrlsByType(output)

        const { dataProvider } = output

        const isMember = !!checkMembership(dataProvider.id)
        if (isMember) dataProvider.logo = await checkLogo(dataProvider.logo)
        else dataProvider.logo = null

        return {
          ...articleWithUrls,
          dataProvider,
        }
      })
    )

    const workWithUrls = findUrlsByType(work)
    const mainDataProviderLink = {
      id: workWithUrls.arxivId || workWithUrls.pubmedId,
      link:
        (workWithUrls.arxivId &&
          `https://arxiv.com/abs/${workWithUrls.arxivId}`) ||
        (workWithUrls.pubmedId &&
          `https://pubmed.ncbi.nlm.nih.gov/PMC${workWithUrls.pubmedId}`),
      name:
        (workWithUrls.arxivId && 'arXiv') ||
        (workWithUrls.pubmedId && 'PubMed'),
    }

    Object.assign(data, {
      ...workWithUrls,
      identifiers: {
        ...work.identifiers,
        doi: work.doi,
      },
      publishedDate: work.publishedDate
        ? work.publishedDate
        : work.yearPublished,
      sourceFulltextUrls:
        (workWithUrls.sourceFulltextUrls &&
          workWithUrls.sourceFulltextUrls[0]) ||
        null,
      outputs: transformedOutputs,
      // A work can come back with `dataProviders: []`; fall back to the first
      // output's provider so the template never gets `undefined`.
      dataProvider:
        workWithUrls.dataProviders?.[0] ??
        transformedOutputs[0]?.dataProvider ??
        null,
      mainDataProviderLink: Object.values(mainDataProviderLink).some(
        (link: any) => link !== null
      )
        ? mainDataProviderLink
        : null,
    })
  } catch (error: any) {
    log(error)
    const prevHistoryUrl = req.headers.referer ?? null

    const serverError = {
      code: error.status,
      // error.data is the parsed 410 body (JSON object or Blob), never render
      // it directly: React throws #31 on objects and the page turns into a 500.
      message:
        error.status === 410
          ? (typeof error.data === 'string' && error.data) ||
            (typeof error.data?.message === 'string' && error.data.message) ||
            `The work with ID ${id} has been disabled`
          : `The page you were looking for could not be found`,
      prevHistoryUrl,
    }
    return {
      props: { serverError },
    }
  }

  try {
    const { doi } = data
    if (!doi) throw new Error('No DOI — no citation')

    const citations = await fetchCitations(doi, {
      styles: CITATION_STYLES,
      locale: LOCALE,
    })
    data.citations = citations
  } catch (citationRetrievalError: any) {
    log(citationRetrievalError)

    data.citations = []
  }

  return {
    props: { data },
  }
}

const ScientificWorkPage = ({ serverError, data }: any) => {
  const { statistics } = useStore()
  const router = useRouter()

  const totalArticlesCount =
    statistics?.totalArticlesCount.toLocaleString('en-GB')
  Header.useSearchBar({
    onQueryChanged: (searchTerm?: any) => {
      router.push(`/search?q=${searchTerm}`)
    },
    initQuery: '',
    searchBarProps: {
      label: `Search ${totalArticlesCount} from papers around the world`,
      placeholder: `Search ${totalArticlesCount} from papers around the world`,
      prependIcon: '#magnify',
      changeOnBlur: false,
    },
  })
  if (serverError) return <Error404 error={serverError} />
  return (
    <>
      <Head>
        <title>{`${data.title ?? ''} - CORE`}</title>
        <Meta data={data} />
      </Head>
      <Template data={data} useOtherVersions />
    </>
  )
}

export default ScientificWorkPage
