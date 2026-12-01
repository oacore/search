import React from 'react'

import styles from './styles.module.css'

import Card from 'components/common/card'
import Button from 'components/common/button'
import TextField from 'components/common/form/text-field'

const AddDataProviderForm = React.forwardRef(
  (
    {
      url,
      onSubmit,
      onUrlChange,
      message,
      setShowForm,
      isFormValid = false,
    }: any,
    ref: any
  ) => {
    const handleSubmit = (event?: any) => {
      event.preventDefault()
      if (onSubmit) onSubmit(event)
    }

    return (
      <Card className={styles['add-data-provider-card']}>
        <h3>Suggest a new data provider</h3>
        <form ref={ref} onSubmit={handleSubmit}>
          <TextField
            id="data-provider-url"
            type="url"
            name="dataProviderUrl"
            label="Data provider URL"
            helper={message.helper}
            placeholder="For example, https://oro.open.ac.uk"
            value={url}
            onChange={onUrlChange}
            variant={message.variant}
            statusIcon
            required
          />
          <div className={styles['submit-section']}>
            <Button
              title={message?.finishButtonTitle}
              type="submit"
              variant="contained"
              disabled={!isFormValid}
            >
              Finish
            </Button>
            <Button
              type="button"
              variant="outlined"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    )
  }
)
export default AddDataProviderForm
