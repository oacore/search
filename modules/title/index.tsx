import React from 'react'
import Head from 'next/head'

import * as classNames from 'components/common/class-names/namespace'

const Title = ({ children, hidden = false, tag: Tag = 'h1' }: any) => {
  if (!(typeof children === 'string'))
    throw new Error('Unsupported children for Title component')

  return (
    <>
      <Head>
        <title>{`${children} - CORE`}</title>
      </Head>
      <Tag className={classNames.use(hidden && 'sr-only')}>{children}</Tag>
    </>
  )
}

export default Title
