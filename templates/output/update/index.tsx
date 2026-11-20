import React from 'react'

import { useReportController } from '../hooks'
import ReportTypeModal from '../report/report-type-modal'
import ReportFormModal from '../report/report-form-modal'
import ReportSuccessModal from '../report/report-success-modal'
import Links from './links'
import styles from './styles.module.css'
import faqSVG from './images/faq.svg'
import takedownSVG from './images/takedown.svg'

import classNames from 'components/common/class-names'
import Button from 'components/common/button'
import Link from 'components/common/link'
import Form, { TextField } from 'components/common/form'
import { observe } from 'store'
import useInput from 'hooks/use-input'

const selectUpdate = (state?: any) => ({
  isModalReportTypeActive: state.isModalReportTypeActive,
  isModalReportFormActive: state.isModalReportFormActive,
  isModalReportSuccessActive: state.isModalReportSuccessActive,
  output: state.output,
  error: state.error,
  isLoading: state.isLoading,
})

const UpdateTemplate = observe(() => {
  const {
    report: {
      isModalReportTypeActive,
      isModalReportFormActive,
      isModalReportSuccessActive,
      output: { id, dataProvider },
      error: errorMessage,
      isLoading,
    },
    getMetadata,
    setErrorMessage,
  } = useReportController(selectUpdate)

  const {
    value: url,
    element: outputUrl,
    bind: bindUrl,
  } = useInput('outputUrl')

  const onSubmitUpdate = (evt?: any) => {
    evt.preventDefault()

    const regexStringPatterns =
      // @ts-expect-error the `s` flag needs ES2018; Next sets target ES2017
      /(http(s)?:\/\/)?core.ac.uk\/(outputs|display|download|download\/pdf)\/\d+|^\d+$/s
    // /(http(s)?:\/\/)?core.ac.uk\/(outputs|display|download)\/\d+|^\d+$/s
    // /(http(s)?:\/\/)?core.ac.uk\/(display|download\/pdf)\/\d+|^\d+$/s
    // @ts-expect-error the `s` flag, as above
    const regexNumberPattern = /\d+/s

    const outputId = url
      .match(regexStringPatterns)
      ?.join('')
      ?.match(regexNumberPattern)
      ?.join('')
    // eslint-disable-next-line no-console
    console.log(`Takedown outputId => ${outputId}`)

    if (!outputId) {
      setErrorMessage(
        <>
          Links starting with https://core.ac.uk/<strong>works</strong> or
          https://core.ac.uk/<strong>search</strong> are not accepted. Please
          see below types of links you can use or contact us.
        </>
      )
    }

    if (outputId) {
      setErrorMessage('')
      getMetadata(outputId)
    }
  }

  return (
    <>
      <section className={classNames.use(styles.header, styles.container)}>
        <h2 className="display">Article Takedown Request </h2>
        <img src={takedownSVG} alt="takedown" />
      </section>
      <section className={classNames.use(styles.update, styles.container)}>
        <div className={styles['update-description']}>
          <p>
            To remove a paper from CORE, please search for the paper using the
            search box at the top of this page.
          </p>
          <p>
            When you have found the paper, please enter the URL of the paper
            from CORE into the form on the right and we will redirect you to the
            correct page.
          </p>
        </div>
        <Form className={styles['update-link']} onSubmit={onSubmitUpdate}>
          <p>Put link to the article here:</p>
          <TextField
            id={url}
            name={outputUrl}
            {...bindUrl}
            label="CORE URL"
            placeholder="e.g. https://core.ac.uk/display/1"
            required
          />
          {errorMessage && (
            <p className={styles['error-message']}>{errorMessage}</p>
          )}

          <Button variant="contained" disabled={isLoading}>
            SUBMIT
          </Button>
        </Form>
      </section>
      <section className={classNames.use(styles.links, styles.container)}>
        <h4 className="display">
          Types of links you can use to fill up the CORE URL field
        </h4>
        <p>
          For example, suppose you wanted to remove the paper: &nbsp;
          <Link
            href="https://core.ac.uk/display/82976757?recSetID="
            target="blank"
          >
            CORE: aggregation use cases for open access
          </Link>
          .
        </p>
        <p> In the CORE URL box, you may enter one of the following:</p>
        <Links />
        <p className={styles['note-warning']}>
          Please note that the form does not accept links which start with
          &quot;https://core.ac.uk/<strong>search</strong>&quot; and
          &quot;https://core.ac.uk/<strong>works</strong>&quot;.
        </p>
      </section>
      <div className={classNames.use(styles.note, styles.container)} />
      <section className={classNames.use(styles.faq, styles.container)}>
        <img src={faqSVG} alt="faq" />
        <p>
          You can find out more information about deleting articles in the
          &nbsp;
          <Link href="https://core.ac.uk/faq">
            &quot;Removing full text or metadata&quot;
          </Link>
          &nbsp;section of the FAQs.
        </p>
      </section>
      {isModalReportTypeActive && <ReportTypeModal />}
      {isModalReportFormActive && <ReportFormModal id={id} />}
      {isModalReportSuccessActive && (
        <ReportSuccessModal dataProvider={dataProvider.name} id={id} />
      )}
    </>
  )
})

export default UpdateTemplate
