import React from 'react'

import styles from './styles.module.css'

import Loader from 'modules/loader'
import Button from 'components/common/button'

const Error404 = ({ error }: any) => {
  if (!error) return <Loader />

  return (
    <article className={styles['error-container']}>
      <section className={styles.error}>
        <h1>Uh-oh</h1>
        <p>{error.message}</p>
        <div className={styles.buttons}>
          <Button
            variant="contained"
            href={error.prevHistoryUrl || '/'}
            tag="a"
          >
            {error.prevHistoryUrl ? 'Go back' : 'Go to homepage'}
          </Button>
          <Button variant="outlined" href="/contact" tag="a">
            Contact us
          </Button>
        </div>
      </section>
    </article>
  )
}

export default Error404
