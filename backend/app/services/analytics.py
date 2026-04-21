import pandas as pd

def compute_analytics(df: pd.DataFrame) -> dict:
    """
    Computes sentiment and category analytics from a dataframe of processed comments.
    """
    # Basic cleaning: drop parsing errors if they exist
    if "classification" in df.columns:
        df = df[df["classification"] != "parsing_error"]
    
    # Drop rows without sentiment or category
    if "sentiment" in df.columns and "category" in df.columns:
        df = df.dropna(subset=["sentiment", "category"])
    
    total_comments = len(df)
    unique_orders = df["order_id"].nunique() if "order_id" in df.columns else total_comments
    
    negative_count = len(df[df["sentiment"] == "سلبي"]) if "sentiment" in df.columns else 0
    negative_percentage = round((negative_count / total_comments) * 100, 1) if total_comments > 0 else 0
    
    sentiment_counts = df["sentiment"].value_counts().to_dict() if "sentiment" in df.columns else {}
    
    cat_counts = df["category"].value_counts().head(10) if "category" in df.columns else pd.Series()
    top_categories = [{"category": str(k).replace("_", " "), "count": int(v)} for k, v in cat_counts.items()]
    
    subcat_counts = df["sub_category"].value_counts().head(15) if "sub_category" in df.columns else pd.Series()
    top_sub_categories = [{"sub_category": str(k).replace("_", " "), "count": int(v)} for k, v in subcat_counts.items()]
    
    # Get a sample of the data for the data table
    sample_df = df.head(100).copy()
    
    # Clean up columns for display (e.g. replacing underscores)
    for col in ["category", "sub_category"]:
        if col in sample_df.columns:
            sample_df[col] = sample_df[col].astype(str).str.replace("_", " ")
            
    # Drop raw output if it exists
    if "raw_output" in sample_df.columns:
        sample_df = sample_df.drop(columns=["raw_output"])
        
    samples = sample_df.fillna("").to_dict(orient="records")
    
    return {
        "total_comments": int(total_comments),
        "unique_orders": int(unique_orders),
        "negative_percentage": float(negative_percentage),
        "sentiment_distribution": sentiment_counts,
        "top_categories": top_categories,
        "top_sub_categories": top_sub_categories,
        "samples": samples
    }
